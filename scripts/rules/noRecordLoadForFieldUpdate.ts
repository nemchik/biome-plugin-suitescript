import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [["noRecordLoadForFieldUpdate.js", 1]],
  description:
    "A `record.load` followed only by body-field `setValue` and `save` should be `record.submitFields`",
  details:
    "Check that `record.submitFields()` accepts the field before you change the code. Oracle's [records reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-records-reference/SKILL.md) says for each field whether it can be updated that way (`nlapiSubmitField`), and marks some as not, such as a transaction's `trandate` and `shippingcost`. Keep `record.load` and `save` for a field it refuses. Whether NetSuite refuses the fields marked that way is unverified.",
  preset: "recommended",
  sources: [safe("SAFE guide, governance best practices")],
  verifications: ["governance-lookup-fields"],
} satisfies RuleData;
