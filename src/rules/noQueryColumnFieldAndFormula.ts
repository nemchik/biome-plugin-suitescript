import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledFunction } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { hasProperty, propertyKeyName } from "../lib/options.ts";
import { tracedReceiver } from "../lib/traced-object.ts";

/** Whether `node` is a `createColumn()` call on a query, or the `columns` of a `query.create()`. */
function makesColumns(node: AnyJsAstNode, model: SemanticModel): boolean {
  if (node.kind === "JS_CALL_EXPRESSION") {
    if (calledFunction(node) !== "createColumn") return false;
    const receiver = tracedReceiver(node, model);
    return receiver === "N/query" || receiver === "N/query.Query";
  }
  if (
    node.kind !== "JS_PROPERTY_OBJECT_MEMBER" ||
    propertyKeyName(node) !== "columns"
  )
    return false;
  // The property, its list, the options, the list of arguments, the arguments, the call.
  const call = node.parent?.parent?.parent?.parent?.parent;
  return (
    call?.kind === "JS_CALL_EXPRESSION" &&
    calledFunction(call) === "create" &&
    tracedReceiver(call, model) === "N/query"
  );
}

// Tier 3, Oracle help, Column.fieldId and Column.formula: a column's `formula` and `fieldId` "cannot be set at the same
// time." Verified (2026.2, a RESTlet, docs/verification/results/query-column-field-and-formula.md):
// such a column throws MUTUALLY_EXCLUSIVE_ARGUMENTS when it is created, by Query.createColumn, by
// Component.createColumn and as a plain object in query.create's `columns`. Only those three are
// checked, on an object traced to N/query: other objects have `columns` too (#390, ADR 0005).
export const noQueryColumnFieldAndFormula = defineRule({
  query: ast("JS_OBJECT_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!hasProperty(node, "fieldId") || !hasProperty(node, "formula")) return;
    if (!node.ancestors().some((a) => makesColumns(a, model))) return;
    registerDiagnostic(
      node,
      "error",
      "A query column cannot set both fieldId and formula.",
    );
  },
});
