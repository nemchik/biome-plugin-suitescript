<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteQLTypeInSearch`

No SuiteQL abbreviation (`PurchOrd`) as the `type` of `search.create`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
search.create({ type: 'PurchOrd' });
```

Reported as error: 'PurchOrd' is a SuiteQL abbreviation, not a search type; use search.Type. (`r-server.js`, line 20).

## Details

Only a `search` that the file traces to `N/search` is checked, not a helper function's parameter of that name.

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Verified: [suiteql-type-in-search](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-type-in-search.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteQLTypeInSearch"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
