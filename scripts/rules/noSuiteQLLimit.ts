import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noSuiteQLLimit.js", 14],
    ["matrix-split-calls.js", 1],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "No `LIMIT` in a literal SuiteQL query, inline or in a same-file `const`: it fails to parse (verified); use `FETCH FIRST n ROWS ONLY` or `ROWNUM`",
  details:
    "A `FETCH FIRST` directly after a top-level `UNION`, `UNION ALL`, `INTERSECT` or `MINUS` is ignored without an error, and `ROWNUM` in the last `UNION ALL` branch limits only that branch. Put the whole set in a subquery and the limit outside it: `SELECT n FROM (... UNION ALL ...) FETCH FIRST 10 ROWS ONLY`. A `LIMIT` in a quoted string, a quoted name or a comment is not reported (that SuiteQL takes comments is unverified).",
  preset: "recommended",
  sources: [
    safe(
      "SAFE guide: SuiteQL syntax reminders",
      "references/appendices/appendix-perf-queries.md",
    ),
  ],
  verifications: ["suiteql-syntax", "suiteql-fetch-union"],
} satisfies RuleData;
