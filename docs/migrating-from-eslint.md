# Migrating from the ESLint plugins

This package is ported from [acdvs/eslint-plugin-suitescript](https://github.com/acdvs/eslint-plugin-suitescript), [btonasse/eslint-plugin-suitescript](https://github.com/btonasse/eslint-plugin-suitescript) and the rules of [acdvs/eslint-plugin-amd](https://github.com/acdvs/eslint-plugin-amd) that apply to SuiteScript. If you lint with one of them today, this page maps each rule to its replacement and lists what changed. The package assumes SuiteScript 2.1 ([ADR 0004](adr/0004-assume-suitescript-2-1-only.md)), so 1.0, 2.0 and 2.x scripts are out of scope.

## Config

ESLint (`eslint.config.js`):

```js
import suitescript from "eslint-plugin-suitescript";

export default [
    ...suitescript.configs.recommended,
    ...suitescript.configs.suitescript2, // the `log` and `util` globals
];
```

Biome (`biome.json`):

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"]
}
```

`configs/recommended` enables the recommended plugin rules, Biome's own recommended rules and the native Biome rules that Oracle's sources ask for, and it declares the SuiteScript globals (`define`, `require`, `log`, `util`). `configs/minimal` and `configs/all` are the smaller and larger presets. See the README for what each enables. Install with `npm i -D @biomejs/biome biome-plugin-suitescript`.

To turn the rules on gradually in a large existing project, one folder, file or feature at a time, see [Adopting the plugin in an existing SDF project](adopting-in-an-existing-project.md).

## Rule mapping

Every ESLint rule that a rule here was ported from, and the rules of [hannasdev/eslint-plugin-suitescript-compat](https://github.com/hannasdev/eslint-plugin-suitescript-compat) that overlap rules here (marked "overlap": the rules here were written independently, not ported from it). Rules here are broader than the ESLint rules they came from in places; each page names its sources and how an overlapping rule differs.

<!-- BEGIN GENERATED TABLE -->

| ESLint plugin | ESLint rule | Rule here |
| --- | --- | --- |
| eslint-plugin-amd | `no-dynamic-require` | [`noDynamicModulePath`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noDynamicModulePath.md) |
| eslint-plugin-amd | `no-extra-deps` | [`noExtraDeps`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noExtraDeps.md) |
| eslint-plugin-amd | `no-extra-params` | [`noExtraParams`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noExtraParams.md) |
| eslint-plugin-amd | `no-invalid-define` | [`noInvalidDefine`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noInvalidDefine.md) |
| eslint-plugin-amd | `no-module-extensions` | [`noModuleExtensions`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noModuleExtensions.md) |
| eslint-plugin-amd | `no-name` | [`noAmdName`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noAmdName.md), [`noAmdNameInScript`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noAmdNameInScript.md) |
| eslint-plugin-suitescript (acdvs) | `api-version` | [`noOldApiVersion`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noOldApiVersion.md), [`requireApiVersion`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireApiVersion.md), [`requireValidApiVersion`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireValidApiVersion.md) |
| eslint-plugin-suitescript (acdvs) | `entry-points` | [`noInvalidEntryPoints`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noInvalidEntryPoints.md), [`requireEntryPoint`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireEntryPoint.md) |
| eslint-plugin-suitescript (acdvs) | `log-args` | [`preferLogDetails`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/preferLogDetails.md), [`requireLogTitle`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireLogTitle.md) |
| eslint-plugin-suitescript (acdvs) | `module-vars` | [`preferMatchingModuleNames`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/preferMatchingModuleNames.md) |
| eslint-plugin-suitescript (acdvs) | `no-invalid-modules` | [`noUnknownModuleDependency`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noUnknownModuleDependency.md), [`noUnknownModules`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noUnknownModules.md) |
| eslint-plugin-suitescript (acdvs) | `no-log-module` | [`noLogModule`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noLogModule.md) |
| eslint-plugin-suitescript (acdvs) | `script-type` | [`noUnsupportedScriptType`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noUnsupportedScriptType.md), [`requireScriptType`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireScriptType.md) |
| eslint-plugin-suitescript (btonasse) | `api-version` | [`noOldApiVersion`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noOldApiVersion.md), [`requireApiVersion`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireApiVersion.md), [`requireValidApiVersion`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireValidApiVersion.md) |
| eslint-plugin-suitescript (btonasse) | `entry-points` | [`noInvalidEntryPoints`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noInvalidEntryPoints.md), [`requireEntryPoint`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireEntryPoint.md) |
| eslint-plugin-suitescript (btonasse) | `log-args` | [`preferLogDetails`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/preferLogDetails.md), [`requireLogTitle`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireLogTitle.md) |
| eslint-plugin-suitescript (btonasse) | `module-vars` | [`preferMatchingModuleNames`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/preferMatchingModuleNames.md) |
| eslint-plugin-suitescript (btonasse) | `no-amd-name` | [`noAmdName`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noAmdName.md), [`noAmdNameInScript`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noAmdNameInScript.md) |
| eslint-plugin-suitescript (btonasse) | `no-extra-modules` | [`noExtraDeps`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noExtraDeps.md), [`noExtraParams`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noExtraParams.md) |
| eslint-plugin-suitescript (btonasse) | `no-invalid-modules` | [`noUnknownModuleDependency`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noUnknownModuleDependency.md), [`noUnknownModules`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noUnknownModules.md) |
| eslint-plugin-suitescript (btonasse) | `no-log-module` | [`noLogModule`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noLogModule.md) |
| eslint-plugin-suitescript (btonasse) | `no-module-extensions` | [`noModuleExtensions`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noModuleExtensions.md) |
| eslint-plugin-suitescript (btonasse) | `script-type` | [`noUnsupportedScriptType`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noUnsupportedScriptType.md), [`requireScriptType`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireScriptType.md) |
| eslint-plugin-suitescript-compat (hannasdev, overlap) | `no-2-1-modules-in-2-0` | [`noSuiteScript21OnlyDependency`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noSuiteScript21OnlyDependency.md), [`noSuiteScript21OnlyModule`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noSuiteScript21OnlyModule.md) |
| eslint-plugin-suitescript-compat (hannasdev, overlap) | `no-2-1-syntax-in-2-0` | [`noModernSyntaxInSuiteScript20`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noModernSyntaxInSuiteScript20.md), [`noSuiteScript20SyntaxError`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noSuiteScript20SyntaxError.md) |
| eslint-plugin-suitescript-compat (hannasdev, overlap) | `require-entrypoint-jsdoc` | [`requireApiVersion`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireApiVersion.md), [`requireScriptType`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireScriptType.md), [`requireValidApiVersion`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/requireValidApiVersion.md) |
| eslint-plugin-suitescript-compat (hannasdev, overlap) | `require-explicit-api-version` | [`noOldApiVersion`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/noOldApiVersion.md) |

<!-- END GENERATED TABLE -->

The table above is generated from the rule data files in `scripts/rules/` by `npm run docs`; change those files, not the table.

## Rules with no direct replacement

| ESLint rule                                              | What replaces it                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `eslint-plugin-amd` `define-indicator`, `sorted-deps`    | Not ported. Both are generic JavaScript style rules, and a generic rule is added only with a SuiteScript-specific justification (see [docs/rule-priority.md](rule-priority.md)).                                                                                                    |

## What changed

- **Options became separate rules.** Biome plugins take no runtime options ([ADR 0002](adr/0002-options-are-separate-rules.md)). The `log-args` options `requireTitle` and `requireDetails` are the rules `requireLogTitle` and `preferLogDetails`, enabled independently.
- **Custom module identifiers are not supported.** The `module-vars` option that adds your own identifiers has no replacement: `preferMatchingModuleNames` checks one fixed identifier per `N/` module, and no rule is generated per project ([ADR 0013](adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)). Leave `preferMatchingModuleNames` off if your identifiers differ.
- **Tags are checked by rules, in `biome check`.** `api-version` is split into `requireValidApiVersion` and `requireApiVersion` (an empty or invalid `@NApiVersion`, or a missing one in a script, both `error`) and `noOldApiVersion` (1.0, 2.0 or 2.x, a `warn` pointing to Oracle's upgrade skill); `script-type` is `noUnsupportedScriptType` and `requireScriptType`. Rules that depend on the script type use the declared `@NScriptType`, and infer it from the returned entry points only when there is none ([ADR 0014](adr/0014-tag-checks-are-rules-and-the-cli-is-retired.md)). To check only your script sources, scope the plugin with Biome's `includes`.
- **Severities and presets are fixed per rule.** A rule is an `error` when the code breaks and a `warn` when it works but should not be done ([ADR 0013](adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)); rules that guess are in no preset ([ADR 0005](adr/0005-guessing-rules-are-in-no-preset.md)). Unlike ESLint, Biome does not let you change a plugin rule's severity or drop one rule from a preset. To enforce only some rules, skip the presets and list them one by one, as the [README](../README.md#choosing-what-to-enforce) shows.
- **`N/log` and `N/util` are globals, each with two opposite styles.** `noLogModule` and `requireLogModule` (and `noUtilModule` and `requireUtilModule`) are separate rules because Oracle's sources disagree ([ADR 0006](adr/0006-suitescript-globals-have-two-opposite-loading-styles.md)). Enable the one that matches your code.
- **More rules.** Most rules here have no ESLint ancestor. They come from Oracle's agent skills, the type definitions and Oracle's documentation; see the [rules table](../README.md#rules).
