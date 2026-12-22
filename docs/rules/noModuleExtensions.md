<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noModuleExtensions`

No `.js` in the module names of `define` and `require` (fixable).

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define('named', ['N/log', 'N/bogus', './lib.js', 'N/record', 'N/search'], (log, bogus, lib, rec) => {
```

Reported as warning: Module name should not include file extension. (`bad.js`, line 1).

## Rule source

- Tier 3: [Oracle help: Custom Module Dependency Paths](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4430268304.html)
- Tier 4: [btonasse `no-module-extensions`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-module-extensions.js)
- Tier 4: [amd `no-module-extensions`](https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/no-module-extensions.ts)
- Verified: [amd-module-loading](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/amd-module-loading.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noModuleExtensions"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
