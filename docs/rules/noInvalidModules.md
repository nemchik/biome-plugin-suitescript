<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noInvalidModules`

Unknown `N/...` modules, and a runtime load of `N/types`, which exists only in the type definitions (verified: it throws MODULE_DOES_NOT_EXIST).

- **Severity:** error
- **Presets:** minimal, recommended, all

## Example

Flagged when this rule alone is enabled:

```js
define('named', ['N/log', 'N/bogus', './lib.js', 'N/record', 'N/search'], (log, bogus, lib, rec) => {
```

Reported as error: Invalid NetSuite module 'N/bogus'. (`bad.js`, line 1).

## Rule source

- Tier 2: [headintheclouddev `N/types`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/types.d.ts)
- Tier 4: [acdvs `no-invalid-modules`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/no-invalid-modules.ts)
- Tier 4: [btonasse `no-invalid-modules`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-invalid-modules.js)
- Verified: [n-types-load](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/n-types-load.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noInvalidModules"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
