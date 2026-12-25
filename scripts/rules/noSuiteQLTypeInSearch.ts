import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["matrix-split-calls.js", 1],
    ["traced-calls.js", 2],
    ["traced-calls-named.js", 2],
    ["traced-calls-required.js", 1],
    ["traced-calls-untraced.js", 0],
    ["traced-calls-own.js", 0],
  ],
  description:
    "No SuiteQL abbreviation (`PurchOrd`) as the `type` of `search.create`",
  details:
    "Only a `search` that the file traces to `N/search` is checked, not a helper function's parameter of that name.",
  preset: "recommended",
  sources: [safe()],
  verifications: ["suiteql-type-in-search"],
} satisfies RuleData;
