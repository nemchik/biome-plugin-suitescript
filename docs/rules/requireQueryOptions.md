<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireQueryOptions`

Required `createColumn`/`createCondition`/`createSort` options (`fieldId` or `formula`, `type` with `formula`, ...) are present.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
query.createColumn({ formula: 'x' });
```

Reported as error: createColumn() needs the 'type' option when it uses 'formula'. (`r-server.js`, line 33).

## Details

Only calls on an object the file traces to `N/query` are checked: the module, `query.create()`, `query.load()`, a query's `root` or join, and a variable that holds only one of these. A method of the same name on any other object, such as a helper function's parameter, is not.

A column written as an object in the `columns` of `query.create()` is checked too, for a `formula` without a `type`. That throws `INVALID_FORMULA_TYPE`, as it does in `createColumn()` (verified in a RESTlet with a constant string formula; for other formulas unverified, inferred from that). The type definitions make the `type` optional, and Oracle's page says both ([C-061](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-061)). `createCondition()` with a `formula` and no `type` is reported too, although what NetSuite does with it is unverified ([C-062](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-062)).

Not checked: the `condition` and `sort` options of `query.create()`, a column there that also has a `fieldId` ([`noQueryColumnFieldAndFormula`](noQueryColumnFieldAndFormula.md) reports it, unless one of the two keys is computed), a list of columns held in a variable or under a computed key, and an object with a spread or a computed key that is not one plain string (`['type']`).

## Rule source

- Tier 2: [headintheclouddev `N/query`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/query.d.ts)
- Tier 3: [Oracle help: Query.createColumn](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510780373.html)
- Tier 3: [Oracle help: query.create](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510275581.html)
- Verified: [query-column-field-and-formula](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/query-column-field-and-formula.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireQueryOptions"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
