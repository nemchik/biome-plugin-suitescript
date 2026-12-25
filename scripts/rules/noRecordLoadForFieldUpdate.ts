import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [["noRecordLoadForFieldUpdate.js", 1]],
  description:
    "A `record.load` followed only by body-field `setValue` and `save` should be `record.submitFields`",
  details:
    "Oracle's [records reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-records-reference/SKILL.md) says for each field whether it can be updated that way (`nlapiSubmitField`), but a field it marks as not may still work: `record.submitFields()` saved an estimate's `trandate` and `shippingcost`, which it marks that way, and `trandate`, `otherrefnum`, `location`, `department`, `class`, `shipdate`, `terms`, `message` and `fob` of a sales order and a purchase order (verified, with a few more in the results below). The purchase order needed `ignoreMandatoryFields: true`, because one of its mandatory fields was empty. Other fields it marks were not tested, so check that the value is saved: with that option, `submitFields()` ignored a field that does not exist without an error.",
  preset: "recommended",
  sources: [safe("SAFE guide, governance best practices")],
  verifications: [
    "governance-lookup-fields",
    "governance-customer-writes",
    "governance-load-transaction",
    "submit-fields-transaction-body",
    "submit-fields-orders",
  ],
} satisfies RuleData;
