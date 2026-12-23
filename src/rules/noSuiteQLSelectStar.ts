import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText } from "../lib/ast.ts";
import { SUITEQL, staticSuiteql } from "../lib/suiteql.ts";

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle's SAFE guide: "Avoid SELECT *" and "Always specify needed columns."
// LOW CONFIDENCE, so no preset includes it: the guide itself recommends a
// `SELECT * ... WHERE ROWNUM <= 1` probe to discover column names, and the rule
// only sees a query built from literals, inline or in a same-file `const` (#42).
export const noSuiteQLSelectStar = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!SUITEQL.test(calleeText(node))) return;
    const sql = staticSuiteql(node, model);
    if (sql && /\bSELECT\s+(DISTINCT\s+)?\*/i.test(sql)) {
      registerDiagnostic(
        node,
        "warning",
        "Name the columns instead of SELECT *.",
      );
    }
  },
});
