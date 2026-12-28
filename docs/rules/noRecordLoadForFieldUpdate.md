<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noRecordLoadForFieldUpdate`

A `record.load` followed only by body-field `setValue` and `save` should be `record.submitFields`.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
const customer = record.load({ id: customerId, type: "customer" });
```

Reported as warning: This record is loaded only to set body fields and save; record.submitFields() does that for less governance. (`noRecordLoadForFieldUpdate.js`, line 8).

## Details

Oracle's [records reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-records-reference/SKILL.md) says for each field whether it can be updated that way (`nlapiSubmitField`), but a field it marks as not may still work: `record.submitFields()` saved an estimate's `trandate` and `shippingcost`, which it marks that way, and `trandate`, `otherrefnum`, `location`, `department`, `class`, `shipdate`, `terms`, `message` and `fob` of a sales order and a purchase order (verified, with a few more in the results below). The purchase order needed `ignoreMandatoryFields: true`, because one of its mandatory fields was empty. Other fields it marks were not tested, so check that the value is saved: with that option, `submitFields()` ignored a field that does not exist without an error.

## Rule source

- Tier 1: [SAFE guide, governance best practices](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Verified: [governance-lookup-fields](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-lookup-fields.md)
- Verified: [governance-customer-writes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-customer-writes.md)
- Verified: [governance-load-transaction](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-load-transaction.md)
- Verified: [submit-fields-transaction-body](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/submit-fields-transaction-body.md)
- Verified: [submit-fields-orders](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/submit-fields-orders.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noRecordLoadForFieldUpdate"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
