import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { unwrap } from "./bindings.ts";
import { objectNames } from "./biome-modules.ts";
import type { ParsedDefine } from "./define.ts";
import { stringValue } from "./options.ts";
import { escapeRegExp } from "./tags.ts";

/**
 * True when a define() module lists the `exports` or `module` dependency, so it can set
 * its entry points there instead of returning them: swc and TypeScript compile `export`
 * to `exports`, and NetSuite reads entry points from `exports` and `module.exports`
 * (verified 2026.2, docs/verification/results/unrunnable-entry-scripts.md, fourth and
 * sixth rounds). The rules that check returned entry points skip such a module.
 */
export function mayExportEntryPoints(
  def: Pick<ParsedDefine, "elements">,
): boolean {
  return def.elements.some((e) => {
    const name = stringValue(e);
    return name === "exports" || name === "module";
  });
}

/**
 * Names returned by a define() callback, or undefined when they cannot be
 * determined statically (spreads, computed keys, calls, conditionals, or a returned
 * variable that any other statement could change).
 */
export function amdReturnedNames(
  def: Pick<ParsedDefine, "body">,
): string[] | undefined {
  if (!def.body) return undefined;
  let statements: readonly AnyJsAstNode[] = [];
  let returned: AnyJsAstNode | undefined;
  if (def.body.kind === "JS_FUNCTION_BODY") {
    statements =
      def.body
        .children()
        .find((c) => c.kind === "JS_STATEMENT_LIST")
        ?.children() ?? [];
    returned = unwrap(
      statements.find((s) => s.kind === "JS_RETURN_STATEMENT")?.children()[0],
    );
  } else {
    returned = unwrap(def.body);
  }

  if (returned?.kind === "JS_OBJECT_EXPRESSION") {
    const { names, opaque } = objectNames(returned);
    return opaque ? undefined : names;
  }
  if (returned?.kind !== "JS_IDENTIFIER_EXPRESSION")
    return returned ? undefined : [];

  // `const o = {...}; o.pageInit = ...; return o;`. Any other statement that names
  // `o` (`o[name] = ...`, `Object.assign(o, ...)`, a function that sets it) may add
  // entry points the rule cannot see, and so may `o` itself when it is not declared
  // here as an object (a parameter: a library returned whole), so it gives up.
  const variable = returned.text;
  const mentions = new RegExp(
    `(^|[^\\w$.])${escapeRegExp(variable)}(?![\\w$])`,
  );
  const names: string[] = [];
  let declared = false;
  for (const s of statements) {
    if (s.kind === "JS_RETURN_STATEMENT") continue;
    if (s.kind === "JS_VARIABLE_STATEMENT") {
      const declarators = s.children()[0]?.children()[0]?.children() ?? [];
      for (const d of declarators) {
        const id = d.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING");
        const initializer = d
          .children()
          .find((c) => c.kind === "JS_INITIALIZER_CLAUSE");
        const init = unwrap(initializer?.children()[0]);
        if (id?.text === variable) {
          if (init?.kind !== "JS_OBJECT_EXPRESSION") return undefined;
          declared = true;
          const { names: found, opaque } = objectNames(init);
          if (opaque) return undefined;
          names.push(...found);
        } else if (initializer && mentions.test(initializer.text)) {
          return undefined;
        }
      }
      continue;
    }
    const assign =
      s.kind === "JS_EXPRESSION_STATEMENT" ? s.children()[0] : undefined;
    const target =
      assign?.kind === "JS_ASSIGNMENT_EXPRESSION"
        ? assign.children()[0]
        : undefined;
    if (target?.kind === "JS_STATIC_MEMBER_ASSIGNMENT") {
      const [object, property] = target.children();
      if (object?.text === variable && property) {
        names.push(property.text);
        continue;
      }
    }
    if (mentions.test(s.text)) return undefined;
  }
  // A parameter (a library returned whole) or anything not declared here.
  return declared ? names : undefined;
}
