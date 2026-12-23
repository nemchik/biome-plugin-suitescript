import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [["noRecordLoadForFieldUpdate.js", 1]],
  description:
    "A `record.load` followed only by body-field `setValue` and `save` should be `record.submitFields`",
  details:
    "Oracle's [records reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-records-reference/SKILL.md) says for each field whether it can be updated that way (`nlapiSubmitField`), but a field it marks as not may still work: `record.submitFields()` saved an estimate's `trandate` and `shippingcost`, which it marks that way (verified). The other fields it marks were not tested, so check that the value is saved.",
  preset: "recommended",
  sources: [safe("SAFE guide, governance best practices")],
  verifications: ["governance-lookup-fields", "submit-fields-transaction-body"],
} satisfies RuleData;
