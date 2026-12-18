<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noOneBasedSublistLoop`

No sublist loop from 1 to `<=` the line count that passes the counter as `line` (lines are 0-based).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
for (let i = 1; i <= lineCount; i++) {
```

Reported as error: Sublist lines start at 0 in SuiteScript 2.1: this loop skips the first line and goes one past the last. Start i at 0 and loop while i < the line count. (`noOneBasedSublistLoop.js`, line 11).

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md)
- Tier 3: [Oracle help: Record.findSublistLineWithValue](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4273157398.html)
- Verified: [record-sublist-line-index](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/record-sublist-line-index.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noOneBasedSublistLoop"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
