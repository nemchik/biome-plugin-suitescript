import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { callsSuiteql, staticSuiteql, suiteqlCode } from "../lib/suiteql.ts";

// Tier 1, Oracle's SAFE guide. references/appendices/appendix-perf-queries.md,
// "SuiteQL Syntax Reminders": "Row limiting: Use `FETCH FIRST N ROWS ONLY` or `WHERE
// ROWNUM <= N` (not `LIMIT`)."
// Verified (docs/verification/results/suiteql-syntax.md): `LIMIT 2` throws
// `SSS_SEARCH_ERROR_OCCURRED` ("Failed to parse SQL ... syntax error"), while `TOP`,
// `FETCH FIRST` and `ROWNUM` run. `OFFSET` runs but is ignored, so the message does not
// suggest it (C-042). A query with `LIMIT` cannot run, so the rule is `error`, in
// `recommended` (ADR 0013). The same probe showed `WITH` and mixed-case `AS` aliases run,
// so neither has a rule (spec #192, user story 82).
// Verified (docs/verification/results/suiteql-fetch-union.md, C-042): `FETCH FIRST` directly
// after a top-level `UNION`, `UNION ALL`, `INTERSECT` or `MINUS` is ignored without an error,
// and it limits all the rows when the set is in a subquery and `FETCH FIRST` is outside it.
// `ROWNUM` in the last `UNION ALL` branch limits only that branch (unverified for the other
// three). So the message says to put the set in a subquery first.
// Only a query built from literals is seen, inline or in a same-file `const` (#42):
// that misses queries but never guesses. `LIMIT` in a quoted string, a quoted name or a comment
// is not part of the query, so it is ignored (#423). Unverified: that SuiteQL takes comments, and
// any quoted name but the alias `"myValue"` (suiteql-syntax.md). A tagged template is not
// read, because its tag may change the text (ADR 0005).
// A `runSuiteQL` on any object is checked, a project's wrapper included: that SuiteQL has no
// LIMIT is true whatever runs the query, so nothing is guessed (#390, ADR 0005).
export const noSuiteQLLimit = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!callsSuiteql(node)) return;
    // Only whether the query is built from literals: `suiteqlCode` reads the others too.
    if (!staticSuiteql(node, model)) return;
    if (/\bLIMIT\s+(\d|\?)/i.test(suiteqlCode(node, model))) {
      registerDiagnostic(
        node,
        "error",
        "SuiteQL has no LIMIT, so this query fails to parse: use FETCH FIRST n ROWS ONLY or ROWNUM <= n. Put a UNION, INTERSECT or MINUS in a subquery first, or its rows are not all limited.",
      );
    }
  },
});
