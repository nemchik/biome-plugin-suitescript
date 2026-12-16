<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `preferLookupFields`

A `record.load` whose record is only read with `getValue`/`getText` should be `search.lookupFields`.

- **Severity:** warn
- **Presets:** all

## Example

Flagged when this rule alone is enabled:

```js
const customer = record.load({ id: customerId, type: "customer" });
```

Reported as warning: This record is loaded only to read body fields; search.lookupFields() reads them for less governance. (`preferLookupFields.js`, line 8).

## Rule source

- Tier 1: [SAFE guide, pitfall 47](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 3: [Oracle help: search.lookupFields](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4345776651.html)
- Verified: [governance-lookup-fields](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-lookup-fields.md)

Enable it with `"plugins": ["biome-plugin-suitescript/preferLookupFields"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
