<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noRecordLoadForLookup`

A `record.load` whose record is only read with `getValue`/`getText` should be `search.lookupFields`.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
const customer = record.load({ id: customerId, type: "customer" });
```

Reported as warning: This record is loaded only to read body fields; search.lookupFields() reads them for less governance. (`noRecordLoadForLookup.js`, line 8).

## Rule source

- Tier 1: [SAFE guide, pitfall 47](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 3: [Oracle help: search.lookupFields](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4345776651.html)
- Verified: [governance-lookup-fields](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-lookup-fields.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noRecordLoadForLookup"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
