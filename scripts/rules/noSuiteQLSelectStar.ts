import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["suiteql-const.js", 2],
    ["matrix-split-calls.js", 1],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "No `SELECT *` in a literal SuiteQL query, inline or in a same-file `const`",
  preset: {
    optIn:
      "the guide itself recommends a `SELECT * ... ROWNUM <= 1` probe, and only literal queries (inline or in a same-file `const`) are seen",
  },
  sources: [
    safe(
      "SAFE guide: performance",
      "references/03-performance-optimization.md",
    ),
  ],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
} satisfies RuleData;
