import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledOn } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { callsSuiteql, SQL_HOLE, suiteqlText } from "../lib/suiteql.ts";
import { isOwnObject } from "../lib/traced-object.ts";

/** Quoted strings, quoted names and comments. */
const NOT_CODE = /'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g;

/** An `OFFSET` with a number or an unknown value, unless it is 0. */
const OFFSET = new RegExp(
  `\\bOFFSET\\s+(?!0+\\s)[\\d${SQL_HOLE}]+\\s+ROWS?\\b`,
  "i",
);

// Oracle's AI connector skill (SKILL.md, the SuiteQL checklist): "No OFFSET/FETCH - use
// ROWNUM pagination" (the skill has a long dash). The SAFE guide's pitfall 46 (SKILL.md) says
// the opposite: "use pagination with `runPaged()` or SuiteQL with OFFSET". A test settled it
// for the first (C-042); it is wrong about `FETCH`, which this rule leaves alone.
// Verified: a literal `OFFSET n ROWS` after an `ORDER BY` runs and is ignored without an
// error, in `runSuiteQL` and in a subquery
// (docs/verification/results/suiteql-offset-params.md) and in `runSuiteQLPaged`
// (suiteql-offset-paged.md). Lower case and `OFFSET` after a join were seen through the AI
// connector only (suiteql-syntax.md). Unverified, inferred from the same pages: `ROW` for
// `ROWS`, a query with no `ORDER BY`, and the `.promise` forms. The query gives the wrong
// rows silently, so the rule is `error`, in `recommended` (ADR 0013).
// An interpolated or concatenated value is a literal by the time NetSuite reads the query. It
// may be 0 for the first page, but no other page works. It could also hold a `?`, which fails
// to parse: the query is broken then too. So neither makes the report a guess (ADR 0005). A
// 0 or a `?` in a same-file `const` is read, and not reported.
// Not reported: `OFFSET ? ROWS`, which fails to parse and so is not ignored
// (suiteql-offset-params.md, suiteql-offset-paged.md); `OFFSET n` without `ROWS`, which
// fails to parse too (seen for `OFFSET 2` through the AI connector: suiteql-syntax.md); and
// `OFFSET 0 ROWS`, which skips nothing.
// The message suggests what was seen to page: `runSuiteQLPaged` without an `OFFSET`
// (suiteql-offset-paged.md) and `ROWNUM` in a subquery (suiteql-rownum-paging.md).
// Calls are matched as `noSuiteQLLimit` does, but not on what is surely the project's own
// object: its `runSuiteQL` may read the `OFFSET` and page by itself (#400, ADR 0005).
export const noSuiteQLOffset = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!callsSuiteql(node)) return;
    const sql = suiteqlText(node, model).replace(NOT_CODE, " ");
    if (!OFFSET.test(sql) || isOwnObject(calledOn(node), model)) return;
    registerDiagnostic(
      node,
      "error",
      "SuiteQL ignores OFFSET without an error, so no row is skipped: page with runSuiteQLPaged and no OFFSET, or with ROWNUM in a subquery.",
    );
  },
});
