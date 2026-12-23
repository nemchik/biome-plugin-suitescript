import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText } from "../lib/ast.ts";
import { SUITEQL, staticSuiteql } from "../lib/suiteql.ts";

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle's SAFE guide: "`SystemNote` is an extremely high-volume table ... Joining
// it in SuiteQL queries causes severe performance degradation and frequent query
// timeouts", "never as a JOIN against a large result set". LOW CONFIDENCE, so no
// preset includes it: a tightly filtered join is fine, and the rule only sees a
// query built from literals, inline or in a same-file `const` (#42).
export const noSuiteQLSystemNoteJoin = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!SUITEQL.test(calleeText(node))) return;
    const sql = staticSuiteql(node, model);
    if (sql && /\b(JOIN\s+|,\s*)SystemNote\b/i.test(sql)) {
      registerDiagnostic(
        node,
        "warning",
        "Do not join SystemNote in a SuiteQL query; query it separately with filters.",
      );
    }
  },
});
