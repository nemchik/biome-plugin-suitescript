import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noSuiteQLLimit.js", 3],
    ["matrix-split-calls.js", 1],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "No `LIMIT` in a literal SuiteQL query, inline or in a same-file `const`: it fails to parse (verified); use `FETCH FIRST n ROWS ONLY` or `ROWNUM`",
  preset: "recommended",
  sources: [
    safe(
      "SAFE guide: SuiteQL syntax reminders",
      "references/appendices/appendix-perf-queries.md",
    ),
  ],
  verifications: ["suiteql-syntax"],
} satisfies RuleData;
