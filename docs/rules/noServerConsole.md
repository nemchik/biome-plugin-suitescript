<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noServerConsole`

`console` is not defined in server scripts, so every `console.*` call throws (verified); use `log.*` (`console` is for client scripts, so Biome's native `noConsole`, which cannot tell them apart, does not fit alongside this rule).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
console.log('a');
```

Reported as error: console is not defined in server scripts, so console.log() throws; use log.debug() instead. (`noServerConsole.js`, line 3).

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/quick-reference.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noServerConsole"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
