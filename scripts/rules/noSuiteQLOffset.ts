import { aiConnector, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noSuiteQLOffset.js", 18],
    ["noSuiteQLOffset-own.js", 4],
  ],
  description:
    "No `OFFSET n ROWS` in SuiteQL: NetSuite ignores it without an error (verified), so no row is skipped",
  details: `So a loop that pages with \`OFFSET\` would read the first rows each time, and one that waits for an empty page may never stop (inferred: no loop was run). Oracle's sources disagree about \`OFFSET\`, and a test settled it: [C-042](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-042). It was tested as \`OFFSET n ROWS\` after an \`ORDER BY\`; \`ROW\`, a query with no \`ORDER BY\` and the \`.promise\` forms are reported too, but are unverified. Lower case and an \`OFFSET\` after a join were seen to be ignored only through the AI connector, not in a script.

To page, use \`runSuiteQLPaged\` without an \`OFFSET\`, or number the sorted rows with \`ROWNUM\` in a subquery:

\`\`\`sql
SELECT id FROM (
  SELECT x.id AS id, ROWNUM AS rn
  FROM (SELECT id FROM customer ORDER BY id) x
  WHERE ROWNUM <= ?
) WHERE rn > ?
\`\`\`

With \`params: [20, 10]\` it gives rows 11 to 20. Name the columns at each level: when the inner query selects \`x.*\`, a named column in the outer one fails with \`Unknown identifier\`.

The rule reads the query in the call or in a same-file \`const\`, also when values are interpolated or concatenated into it. An offset whose value is not known is reported even though it may be 0, as on a first page: no other page works. It does not report:

- \`OFFSET ? ROWS\`. A bound offset is not ignored: the query fails to parse, so it stops with an error instead of returning the wrong rows (verified).
- \`OFFSET n\` without \`ROW\` or \`ROWS\`, which fails to parse too (seen through the AI connector).
- \`OFFSET 0 ROWS\`, which skips nothing.
- \`runSuiteQL\` on an object that is surely the project's own: one of its modules, one made with \`{}\` or \`new\`, or a function or class of the file. On an object that cannot be traced, such as a helper function's parameter, it is reported.

It misses an \`OFFSET\` when the query is given as \`{ query }\`, a name in parentheses, an options object kept in a \`const\`, or a value with a TypeScript assertion around it, when \`join()\` or \`concat()\` builds it, and when the clause, or part of it, is in a conditional or in another \`const\`.`,
  preset: "recommended",
  sources: [aiConnector("AI connector skill: SuiteQL checklist")],
  verifications: [
    "suiteql-syntax",
    "suiteql-offset-params",
    "suiteql-offset-paged",
    "suiteql-rownum-paging",
  ],
} satisfies RuleData;
