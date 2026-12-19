<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noMultipleDefine`

A script calls `define()` only once (Oracle requires it; NetSuite runs the first and silently ignores the rest, verified).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
define('named', ['N/record', 'N/bogus'], (record) => {
```

Reported as error: A script can call define() only once: NetSuite runs the first and silently ignores the rest, so this code never runs. (`minimal-second-define.js`, line 11).

## Rule source

- Tier 3: [Oracle help: entry point validation](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4527904430.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [library-load-define-shapes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/library-load-define-shapes.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noMultipleDefine"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
