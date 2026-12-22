import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [["noRecordLoadForFieldUpdate.js", 1]],
  description:
    "A `record.load` followed only by body-field `setValue` and `save` should be `record.submitFields`",
  preset: "recommended",
  sources: [safe("SAFE guide, governance best practices")],
  verifications: ["governance-lookup-fields"],
} satisfies RuleData;
