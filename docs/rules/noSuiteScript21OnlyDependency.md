<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteScript21OnlyDependency`

A 2.0 or 2.x server script with `@NScriptType` has no 2.1-only module (`N/llm`, `N/pgp`, `N/crypto/random`, ...) as a `define` dependency.

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
import * as llm from 'N/llm';
```

Reported as error: N/llm is SuiteScript 2.1 only, but this file is tagged @NApiVersion 2.x, so NetSuite refuses the script record; change the tag to 2.1. (`esm-2x-new-module.js`, line 6).

## Details

NetSuite refuses its script record: verified for each module in a 2.0 server script, and for `N/llm` under 2.x. The others are counted under 2.x since NetSuite evaluates a 2.x file with the same module loader (ADR 0016's one-mechanism amendment).

A list written in the `define()` call counts whatever the factory is. Beside an inline one, a factory given by name was verified, in a 2.0 Suitelet with `N/llm`. One built by a call, in parentheses, an object or a UMD wrapper's parameter, and any of these under 2.x, is inferred from [define-list-any-factory](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/define-list-any-factory.md) (ADR 0016's one-mechanism amendment).

In an ES module source with no `define`, an import or re-export its build keeps as a dependency counts: every one in JavaScript except with empty braces (`export {} from`), and in TypeScript a side-effect import or an `export *`. A type-only one does not count, nor does one in a `declare module` block. That NetSuite refuses the record for a re-export is inferred from [suitescript-2-1-only-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitescript-2-1-only-modules.md) (ADR 0016's one-mechanism amendment): no compiled re-export was deployed.

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 3: [Oracle help: SuiteScript 2.1 Modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html)
- Tier 4: [hannasdev `no-2-1-modules-in-2-0` (overlap)](https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/no-2-1-modules-in-2-0.js)
- Verified: [suitescript-2-1-only-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitescript-2-1-only-modules.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [define-list-any-factory](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/define-list-any-factory.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteScript21OnlyDependency"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
