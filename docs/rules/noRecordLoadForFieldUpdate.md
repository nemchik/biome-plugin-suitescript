<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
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

Check that `record.submitFields()` accepts the field before you change the code. Oracle's [records reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-records-reference/SKILL.md) says for each field whether it can be updated that way (`nlapiSubmitField`), and marks some as not, such as a transaction's `trandate` and `shippingcost`. Keep `record.load` and `save` for a field it refuses. Whether NetSuite refuses the fields marked that way is unverified.

## Rule source

- Tier 1: [SAFE guide, governance best practices](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Verified: [governance-lookup-fields](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-lookup-fields.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noRecordLoadForFieldUpdate"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
