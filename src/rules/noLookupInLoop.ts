import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { isFunction } from "../lib/ast.ts";
import { sameKindAndText } from "../lib/bindings.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { requiredModule } from "../lib/require-calls.ts";

const LOOKUPS: Record<string, string[]> = {
  "N/query": ["runSuiteQL", "runSuiteQLPaged"],
  "N/record": ["load"],
  "N/search": ["create", "load", "lookupFields"],
};
const ITERATORS = /\.(forEach|each|map)$/;

/** The module a receiver holds, whatever its name; by its usual name when nothing says. */
const moduleOf = (receiver: AnyJsAstNode, model: SemanticModel): string =>
  moduleOfReceiver(receiver, model) ??
  requiredModule(receiver, model) ??
  `N/${receiver.text}`;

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
      if (ITERATORS.test(callee?.text ?? "")) return true;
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
// Only record.load is named for records, so record.create and submitFields are not
// flagged. NetSuite calls a Map/Reduce `map` or `reduce` once per key, so a lookup
// directly in one is not in a loop and is not reported; a loop inside one is.
// In `recommended` (docs/rule-priority.md, "Severity and presets"): Oracle says "NEVER",
// and the lookups spend governance units.
export const noLookupInLoop = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    let callee = node.callee;
    let suffix = "";
    // `search.lookupFields.promise()` is `search.lookupFields()`.
    if (
      callee?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
      callee.children()[1]?.text === "promise"
    ) {
      callee = callee.object;
      suffix = ".promise";
    }
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [receiver, member] = callee.children();
    if (receiver?.kind !== "JS_IDENTIFIER_EXPRESSION" || !member) return;
    if (!Object.values(LOOKUPS).flat().includes(member.text)) return;
    if (!LOOKUPS[moduleOf(receiver, model)]?.includes(member.text)) return;
    if (inLoop(node)) {
      // From its parts: the callee's own text has the line breaks and comments in it (#317).
      const call = `${receiver.text}.${member.text}${suffix}()`;
      registerDiagnostic(
        node,
        "warning",
        `${call} inside a loop; fetch what you need with one search or query instead.`,
      );
    }
  },
});
