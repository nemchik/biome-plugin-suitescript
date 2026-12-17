<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteScript21OnlyModule`

No 2.1-only module (`N/llm`, `N/pgp`, `N/dataStore`, ...; `N/crypto/random` in server scripts) in a file tagged `@NApiVersion` 2.0 or 2.x (verified for `N/pgp` and `N/crypto/random`; the other four unverified).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
define(['N/llm', 'N/pgp', 'N/crypto/random', 'N/dataStore', 'N/documentCapture', 'N/machineTranslation', 'N/record'], function (llm, pgp, random, dataStore, documentCapture, machineTranslation, record) {
```

Reported as error: N/llm is SuiteScript 2.1 only, but this file is tagged @NApiVersion 2.0; change the tag to 2.1. (`noSuiteScript21OnlyModule.js`, line 5).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 3: [Oracle help: SuiteScript 2.1 Modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html)
- Verified: [suitescript-2-1-only-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitescript-2-1-only-modules.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteScript21OnlyModule"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
