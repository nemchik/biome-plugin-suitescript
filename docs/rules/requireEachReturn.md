<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireEachReturn`

A `.run().each` or `.iterator().each` callback, or its `.each.promise` form, returns a value (`true` to continue).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
search.run().each((r) => {
```

Reported as error: The each() callback must return true to continue to the next row. (`r-server.js`, line 51).

## Details

To read one search row, use `getRange({ start: 0, end: 1 })` instead. Checked in SuiteScript only, and not on one of the project's own modules or objects (`own.run().each()`, `this`, a `new` one). A search or a summary that a helper function gets as a parameter is.

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 1: [learning skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-learning/SKILL.md)
- Tier 2: [headintheclouddev verification `server-promise-apis`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/server-promise-apis.md)
- Verified: [governance-lookup-fields](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-lookup-fields.md)
- Verified: [search-createcolumn-string](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/search-createcolumn-string.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireEachReturn"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
