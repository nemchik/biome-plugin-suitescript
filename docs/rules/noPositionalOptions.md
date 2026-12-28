<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noPositionalOptions`

No literal passed where a module function takes an options object (`record.load('customer', 1)`).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
record.load('customer', 1);
```

Reported as error: record.load() takes an options object, not positional arguments. (`r-typings.js`, line 6).

## Details

A string to `search.createColumn()` works (verified) and is left to `noPositionalCreateColumn`.

## Rule source

- Tier 2: [headintheclouddev `N/*`](https://github.com/headintheclouddev/typings-suitescript-2.1/tree/47f906986ddf44e251ca91c10fdddeb88bb54a57/N)
- Verified: [search-createcolumn-string](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/search-createcolumn-string.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noPositionalOptions"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
