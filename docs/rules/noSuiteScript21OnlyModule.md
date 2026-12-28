<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteScript21OnlyModule`

No 2.1-only module (`N/llm`, `N/pgp`, `N/dataStore`, ...) in a file tagged `@NApiVersion` 2.0 or 2.x (verified for all six).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```ts
import * as llm from 'N/llm';
```

Reported as error: N/llm is SuiteScript 2.1 only, but this file is tagged @NApiVersion 2.x; change the tag to 2.1. (`esm-2x-new-module.ts`, line 7).

## Details

`N/crypto/random` is reported only in server scripts. A `define` dependency of a server script with `@NScriptType` is `noSuiteScript21OnlyDependency`'s, and so is an import or re-export that the build of such a script's ES module keeps as a dependency.

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 3: [Oracle help: SuiteScript 2.1 Modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html)
- Tier 4: [hannasdev `no-2-1-modules-in-2-0` (overlap)](https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/no-2-1-modules-in-2-0.js)
- Verified: [suitescript-2-1-only-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitescript-2-1-only-modules.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteScript21OnlyModule"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
