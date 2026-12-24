import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { hasProperty } from "../lib/options.ts";

// Tier 3, Oracle help, Column.fieldId and Column.formula: a column's `formula` and `fieldId` "cannot be set at the same
// time." Verified (2026.2, a RESTlet, docs/verification/results/query-column-field-and-formula.md):
// such a column throws MUTUALLY_EXCLUSIVE_ARGUMENTS when it is created, by Query.createColumn, by
// Component.createColumn and as a plain object in query.create's `columns`.
export const noQueryColumnFieldAndFormula = defineRule({
  query: ast("JS_OBJECT_EXPRESSION"),
  run(node) {
    if (!hasProperty(node, "fieldId") || !hasProperty(node, "formula")) return;
    const inColumn = node.ancestors().some((a) => {
      if (a.kind === "JS_CALL_EXPRESSION")
        return /createColumn$/.test(calleeText(a));
      return (
        a.kind === "JS_PROPERTY_OBJECT_MEMBER" &&
        a.children()[0]?.text === "columns"
      );
    });
    if (inColumn) {
      registerDiagnostic(
        node,
        "error",
        "A query column cannot set both fieldId and formula.",
      );
    }
  },
});
