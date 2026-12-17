<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noFindLineGreaterThanZero`

No `findSublistLineWithValue()` result compared with `> 0` (it returns 0 for the first line and -1 when not found).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
if (rec.findSublistLineWithValue(options) > 0) log.debug({ title: 'found', details: 1 });
```

Reported as error: findSublistLineWithValue() returns 0 for the first line and -1 when nothing matches: compare with `>= 0` instead. (`noFindLineGreaterThanZero.js`, line 11).

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md)
- Tier 3: [Oracle help: Record.findSublistLineWithValue](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4273157398.html)
- Verified: [record-sublist-line-index](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/record-sublist-line-index.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noFindLineGreaterThanZero"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
