<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteScript21OnlyDependency`

A server script with `@NScriptType`, tagged `@NApiVersion` 2.0 or 2.x, has no 2.1-only module (`N/llm`, `N/pgp`, `N/crypto/random`, ...) as a `define` dependency (NetSuite refuses its script record: verified for each module in a 2.0 server script, and for `N/llm` under 2.x; the others are counted under 2.x since NetSuite evaluates a 2.x file with the same module loader, ADR 0016's one-mechanism amendment).

- **Severity:** error
- **Presets:** minimal, recommended, all

## Example

Flagged when this rule alone is enabled:

```js
define(['N/llm', 'N/pgp', 'N/crypto/random', 'N/dataStore', 'N/documentCapture', 'N/machineTranslation', 'N/record'], function (llm, pgp, random, dataStore, documentCapture, machineTranslation, record) {
```

Reported as error: N/llm is SuiteScript 2.1 only, but this file is tagged @NApiVersion 2.0, so NetSuite refuses the script record; change the tag to 2.1. (`noSuiteScript21OnlyModule.js`, line 5).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 3: [Oracle help: SuiteScript 2.1 Modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html)
- Tier 4: [hannasdev `no-2-1-modules-in-2-0` (overlap)](https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/no-2-1-modules-in-2-0.js)
- Verified: [suitescript-2-1-only-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitescript-2-1-only-modules.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteScript21OnlyDependency"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
