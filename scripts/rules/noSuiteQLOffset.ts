import { aiConnector, type RuleData } from "../sources.ts";

export default {
  cases: [["noSuiteQLOffset.js", 15]],
  description:
    "No `OFFSET n ROWS` in SuiteQL: NetSuite ignores it without an error (verified), so no row is skipped",
  details: `So a loop that pages with \`OFFSET\` would read the first rows each time, and one that waits for an empty page may never stop (inferred: no loop was run). Oracle's sources disagree about \`OFFSET\`, and a test settled it: [C-042](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-042). It was tested as \`OFFSET n ROWS\` after an \`ORDER BY\`; \`ROW\`, a query with no \`ORDER BY\` and the \`.promise\` forms are reported too, but are unverified.

To page, use \`runSuiteQLPaged\` without an \`OFFSET\`, or number the sorted rows with \`ROWNUM\` in a subquery:

\`\`\`sql
SELECT id FROM (
  SELECT x.id AS id, ROWNUM AS rn
  FROM (SELECT id FROM customer ORDER BY id) x
  WHERE ROWNUM <= ?
) WHERE rn > ?
\`\`\`

With \`params: [20, 10]\` it gives rows 11 to 20. Name the columns at each level: when the inner query selects \`x.*\`, a named column in the outer one fails with \`Unknown identifier\`.

The rule reads the query in the call or in a same-file \`const\`, also when values are interpolated or concatenated into it. It does not report:

- \`OFFSET ? ROWS\`. A bound offset is not ignored: the query fails to parse, so it stops with an error instead of returning the wrong rows (verified).
- \`OFFSET n\` without \`ROW\` or \`ROWS\`, which fails to parse too (seen through the AI connector).
- \`OFFSET 0 ROWS\`, which skips nothing.
- An \`OFFSET\` clause held entirely in a variable.
- \`runSuiteQL\` on an object that is surely the project's own: one of its modules, or one made with \`{}\` or \`new\`. On an object that cannot be traced, such as a helper function's parameter, it is reported.`,
  preset: "recommended",
  sources: [aiConnector("AI connector skill: SuiteQL checklist")],
  verifications: [
    "suiteql-syntax",
    "suiteql-offset-params",
    "suiteql-offset-paged",
    "suiteql-rownum-paging",
  ],
} satisfies RuleData;
