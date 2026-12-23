import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["matrix-split-calls.js", 1],
  ],
  description:
    "No SuiteQL abbreviation (`PurchOrd`) as the `type` of `search.create`",
  preset: "recommended",
  sources: [safe()],
  verifications: ["suiteql-type-in-search"],
} satisfies RuleData;
