import {
  type AnyJsAstNode,
  ast,
  nodeKinds,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import {
  functionName,
  isAnyFunction,
  isFunction,
  oneLine,
  withoutPromise,
} from "../lib/ast.ts";
import { declarationOf, sameKindAndText, unwrap } from "../lib/bindings.ts";
import { moduleSource } from "../lib/biome-modules.ts";
import { CALL_NODES, defineCalls, isDefineCall } from "../lib/define.ts";
import { defineRule, perFile } from "../lib/file.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { callArguments, stringValue } from "../lib/options.ts";
import { parametersOf } from "../lib/parameters.ts";
import { requiredModule } from "../lib/require-calls.ts";

const LOOKUPS: Record<string, string[]> = {
  "N/query": ["runSuiteQL", "runSuiteQLPaged"],
  "N/record": ["load"],
  "N/search": ["create", "load", "lookupFields"],
};
const ITERATORS = ["each", "forEach", "map"];

const STRING_NODES = nodeKinds("JS_STRING_LITERAL_EXPRESSION");

/** Every string in the file around a node. */
const strings = perFile(
  (root) => new Set(root.descendants(STRING_NODES).map(stringValue)),
);

/**
 * Whether `declaration` is a parameter of a factory that a wrapper gives to `define`, in a
 * file that names `module`: `(function (root, factory) { define(["N/record"], factory); })(this,
 * function (record) { ... })`, or a function passed to `define` by its name.
 */
function isWrappedFactoryParameter(
  declaration: AnyJsAstNode,
  module: string,
): boolean {
  const fn = declaration.ancestors().find(isAnyFunction);
  const isParameter =
    fn &&
    parametersOf(fn)
      .flatMap((p) => [p, ...p.children()])
      .some((p) => sameKindAndText(p, declaration));
  if (!isParameter) return false;
  const call = fn.parent?.parent?.parent;
  const wrapper =
    call?.kind === "JS_CALL_EXPRESSION" ? unwrap(call.callee) : undefined;
  const name = functionName(fn);
  const isGiven = wrapper
    ? isFunction(wrapper) && wrapper.descendants(CALL_NODES).some(isDefineCall)
    : defineCalls(fn).some((n) => callArguments(n).at(-1)?.text === name);
  return isGiven && strings(fn).has(module);
}

/**
 * The module a receiver holds, whatever its name. By its usual name only when the file does
 * not say: nothing declares it, or a wrapper hands it to a factory. A name the file gives
 * to anything else is not a module (ADR 0005: a rule in a preset does not guess).
 */
function moduleOf(
  receiver: AnyJsAstNode,
  model: SemanticModel,
): string | undefined {
  const module =
    moduleOfReceiver(receiver, model) ?? requiredModule(receiver, model);
  if (module) return module;
  const usual = `N/${receiver.text}`;
  const declaration = declarationOf(receiver, model);
  if (!declaration) return usual;
  const item = declaration.ancestors().find((a) => a.kind === "JS_IMPORT");
  if (item) {
    // `import { record } from "N"`
    const source = moduleSource(item);
    const named = source?.named.find(
      (n) => n.binding.text === declaration.text,
    );
    return source?.name === "N" && named ? `N/${named.member}` : undefined;
  }
  return isWrappedFactoryParameter(declaration, usual) ? usual : undefined;
}

/** Whether `loop` runs `part`, the child it holds the lookup in, again on each pass. */
function repeats(loop: AnyJsAstNode, part: AnyJsAstNode): boolean {
  switch (loop.kind) {
    case "JS_FOR_STATEMENT":
      return !sameKindAndText(loop.initializer, part);
    case "JS_FOR_OF_STATEMENT":
    case "JS_FOR_IN_STATEMENT":
      return !sameKindAndText(loop.expression, part);
    case "JS_WHILE_STATEMENT":
    case "JS_DO_WHILE_STATEMENT":
      return true;
    default:
      return false;
  }
}

/** Whether `node` is in a loop, or in a function passed to `forEach`, `each` or `map`. */
function inLoop(node: AnyJsAstNode): boolean {
  let part = node;
  let inFunction = false;
  for (const ancestor of node.ancestors()) {
    if (repeats(ancestor, part)) return true;
    if (inFunction && ancestor.kind === "JS_CALL_ARGUMENT_LIST") {
      const callee = ancestor.parent?.parent?.children()[0];
      if (
        callee?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
        ITERATORS.includes(callee.member?.text ?? "")
      )
        return true;
    }
    inFunction ||= isFunction(ancestor);
    part = ancestor;
  }
  return false;
}

// Oracle's SAFE guide: "NEVER run queries inside loops" (the N+1 problem) and
// "Loading records in loops: use searches or bulk operations." Loading a record or
// running a query or search per iteration burns governance; `search.lookupFields` costs
// 1 unit per call (verified, docs/verification/results/governance-lookup-fields.md).
// A bare call (`const { load } = record`, or `load` imported by name) is not reported.
// Only record.load is named for records, so record.create and submitFields are not
// flagged. NetSuite calls a Map/Reduce `map` or `reduce` once per key, so a lookup
// directly in one is not in a loop and is not reported; a loop inside one is.
// In `recommended` (docs/rule-priority.md, "Severity and presets"): Oracle says "NEVER",
// and the lookups spend governance units.
export const noLookupInLoop = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = withoutPromise(node.callee);
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [receiver, member] = callee.children();
    if (receiver?.kind !== "JS_IDENTIFIER_EXPRESSION" || !member) return;
    if (!Object.values(LOOKUPS).flat().includes(member.text)) return;
    const module = moduleOf(receiver, model);
    if (!module || !LOOKUPS[module]?.includes(member.text)) return;
    if (node.callee && inLoop(node)) {
      registerDiagnostic(
        node,
        "warning",
        `${oneLine(node.callee)}() inside a loop; fetch what you need with one search or query instead.`,
      );
    }
  },
});
