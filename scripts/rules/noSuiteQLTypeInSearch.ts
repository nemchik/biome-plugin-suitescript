import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls.js", 0],
  ],
  description:
    "No SuiteQL abbreviation (`PurchOrd`) as the `type` of `search.create`",
  preset: "recommended",
  sources: [safe()],
  verifications: ["suiteql-type-in-search"],
} satisfies RuleData;
