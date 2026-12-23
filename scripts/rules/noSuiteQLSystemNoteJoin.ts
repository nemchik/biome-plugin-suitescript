import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["suiteql-const.js", 1],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "No `JOIN SystemNote` in a literal SuiteQL query, inline or in a same-file `const`",
  preset: {
    optIn:
      "a tightly filtered join is fine, and only literal queries (inline or in a same-file `const`) are seen",
  },
  sources: [safe()],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
} satisfies RuleData;
