import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText } from "../lib/ast.ts";
import { hasProperty } from "../lib/options.ts";

// Tier 3, Oracle help, Column.fieldId and Column.formula: a column's `formula` and `fieldId` "cannot be set at the same
// time." What NetSuite does with a column that sets both is unverified: the type definitions
// repository ran plain columns with one or the other, never both
// (https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/query-create-plain-options.md).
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
