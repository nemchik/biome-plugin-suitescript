<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUtilModule`

Opt-in style: use the global `util`, not `N/util` (the opposite of `requireUtilModule`).

- **Severity:** warn
- **Presets:** none (opt-in)
- **Opt-in:** the opposite style to `requireUtilModule`; enable only one

## Example

Flagged when this rule alone is enabled:

```js
define(['N/util'], (util) => {
```

Reported as warning: Use global util instead of the N/util module. (`r-util-module.js`, line 1).

## Rule source

- Tier 3: [Oracle help: util Object](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4387813290.html)
- Verified: [globals-log-util](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util.md)
- Verified: [globals-log-util-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-suitelet.md)
- Verified: [globals-log-util-mapreduce](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-mapreduce.md)
- Verified: [globals-log-util-scheduled](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-scheduled.md)
- Verified: [globals-log-util-userevent](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-userevent.md)
- Verified: [globals-log-util-entry-points](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-entry-points.md)
- Verified: [client-globals-and-record-id](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-globals-and-record-id.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUtilModule"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
