<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noMixedRecordMode`

No dynamic-mode line calls (`selectNewLine`, `commitLine`, ...) on a standard-mode record, nor `setSublistValue` on a dynamic-mode one: they are not functions there (verified).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
standard.selectNewLine({ sublistId: "line" });
```

Reported as error: A standard-mode record has no 'selectNewLine()' (it throws a TypeError): use the line-index methods, or create the record with isDynamic: true. (`noMixedRecordMode.js`, line 9).

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md)
- Verified: [record-mode-mismatch](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/record-mode-mismatch.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noMixedRecordMode"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
