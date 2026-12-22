import {
  type AnyJsAstNode,
  ast,
  type Binding,
  defineRule,
  type JsTemplateExpression,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { constInitializer, unwrap } from "../lib/bindings.ts";
import { callArguments } from "../lib/options.ts";
import { isModuleRequire } from "../lib/require-calls.ts";

const TYPE_ASSERTIONS = new Set([
  "TS_AS_EXPRESSION",
  "TS_SATISFIES_EXPRESSION",
  "TS_TYPE_ASSERTION_EXPRESSION",
]);

/** The value inside parentheses and type assertions (`["N/record"] as const`). */
function bareValue(node: AnyJsAstNode | undefined): AnyJsAstNode | undefined {
  let current = unwrap(node);
  while (current && TYPE_ASSERTIONS.has(current.kind)) {
    current = unwrap(
      current.children().find((c) => c.kind.endsWith("_EXPRESSION")),
    );
  }
  return current;
}

const LIST_CHANGES = new Set([
  "copyWithin",
  "fill",
  "pop",
  "push",
  "reverse",
  "shift",
  "sort",
  "splice",
  "unshift",
]);

/** Whether the file changes the list a `const` holds: `names.push(x)`, `names[0] = x`. */
function isChangedList(binding: Binding): boolean {
  return binding.allReads().some((read) => {
    const member = read.syntax().parent?.parent;
    if (
      member?.kind === "JS_COMPUTED_MEMBER_ASSIGNMENT" ||
      member?.kind === "JS_STATIC_MEMBER_ASSIGNMENT"
    )
      return true;
    return (
      member?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
      member.parent?.kind === "JS_CALL_EXPRESSION" &&
      LIST_CHANGES.has(member.children()[1]?.text ?? "")
    );
  });
}

/** What an expression is, following a `const` that nothing changes to its value. */
function fixedValue(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  let current = bareValue(node);
  for (let step = 0; step < 5; step++) {
    if (current?.kind !== "JS_IDENTIFIER_EXPRESSION") return current;
    const reference = current.children()[0];
    if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
    const binding = model.binding(reference);
    if (!binding || isChangedList(binding)) return undefined;
    current = bareValue(constInitializer(binding.syntax()));
  }
  return undefined;
}

/** A string literal or a template with nothing inserted, or a `const` that holds one. */
function isFixedName(node: AnyJsAstNode, model: SemanticModel): boolean {
  const value = fixedValue(node, model);
  if (value?.kind === "JS_STRING_LITERAL_EXPRESSION") return true;
  if (value?.kind !== "JS_TEMPLATE_EXPRESSION") return false;
  const template = value as JsTemplateExpression;
  return (
    !template.tag &&
    !template.elements.some((e) => e.kind === "JS_TEMPLATE_ELEMENT")
  );
}

const listItems = (list: AnyJsAstNode): readonly AnyJsAstNode[] =>
  list.children()[0]?.children() ?? [];

// Oracle's OWASP skill: "Hardcode module paths; never build from input."
// A module name passed to require() must be fixed in the source: a string, a plain
// template, a `const` that holds one, or a list of them. NetSuite loads a path worked
// out at run time too (docs/verification/results/amd-module-loading.md, whose `load`
// passes one to `require`), so the reason is the skill's: input must not pick the module.
// ADR 0013: `error`, at the OWASP skill's level for a dynamic require()
// (quick-reference.md P41, High).
export const noDynamicModulePath = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!isModuleRequire(node, model)) return;
    const first = callArguments(node)[0];
    if (!first) return;
    const written = bareValue(first);
    const names =
      written?.kind === "JS_ARRAY_EXPRESSION" ? listItems(written) : [first];
    for (const name of names) {
      if (isFixedName(name, model)) continue;
      // A `const` list is a name of its own only when it is the whole argument.
      const list = name === first ? fixedValue(name, model) : undefined;
      if (
        list?.kind === "JS_ARRAY_EXPRESSION" &&
        listItems(list).every((item) => isFixedName(item, model))
      )
        continue;
      registerDiagnostic(
        name,
        "error",
        "Pass require() a fixed module name (a string, or a const that holds one), not an expression.",
      );
    }
  },
});
