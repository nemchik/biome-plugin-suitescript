<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noPositionalCreateColumn`

`search.createColumn()` takes an options object (`{ name, join }`), not a field id and join (`createColumn('email', 'salesrep')`).

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
search.createColumn('entityid');
```

Reported as warning: Pass search.createColumn() an options object ({ name, join }), not a field id and join: SuiteScript 2.1 uses options objects. (`noPositionalCreateColumn.js`, line 9).

## Details

The string form works (verified), but SuiteScript 2.1 uses options objects.

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md)
- Verified: [search-createcolumn-string](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/search-createcolumn-string.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noPositionalCreateColumn"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
