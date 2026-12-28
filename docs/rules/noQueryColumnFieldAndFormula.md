<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noQueryColumnFieldAndFormula`

A query column cannot set both `fieldId` and `formula`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
query.createColumn({ fieldId: 'id', formula: 'x' });
```

Reported as error: A query column cannot set both fieldId and formula. (`pages-bad.js`, line 9).

## Details

Oracle says the two cannot be set at the same time. A column that sets both throws `MUTUALLY_EXCLUSIVE_ARGUMENTS` when it is created (verified in a RESTlet). Checked in the `columns` of `query.create()`, and in `createColumn()` on a query the file traces to `N/query`, not in other objects with `columns`.

## Rule source

- Tier 3: [Oracle help: Column.fieldId](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510788976.html)
- Tier 3: [Oracle help: Column.formula](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510789062.html)
- Verified: [query-column-field-and-formula](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/query-column-field-and-formula.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noQueryColumnFieldAndFormula"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
