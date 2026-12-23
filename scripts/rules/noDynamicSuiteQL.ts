import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-suiteql.js", 2],
    ["suiteql-const-interpolation.js", 1],
    ["noDynamicSuiteQL-long.js", 0],
    ["noDynamicSuiteQL-long-dynamic.js", 3],
    // Missed: a call split before `.promise` (#323).
    ["matrix-split-calls.js", 0],
  ],
  description:
    "`runSuiteQL` queries use `?` placeholders, not concatenation or template literals",
  details:
    "Calls that pass `params`, and text spliced only from same-file `const` strings, are skipped.",
  preset: "recommended",
  sources: [owasp()],
} satisfies RuleData;
