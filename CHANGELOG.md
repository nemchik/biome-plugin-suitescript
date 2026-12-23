# Changelog

## [2.0.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v1.1.1...biome-plugin-suitescript-v2.0.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* rules and presets are renamed or deleted, and many rules report more or less. [Upgrading from 1.x to 2.0](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/upgrading-to-2.0.md) lists each change and what to do about it.
* **rules:** 21 rules have new names. Biome stops with an error on an old name, so replace it in your config's plugins:
    - `entryPoints` is now `noInvalidEntryPoints`
    - `logRequireDetails` is now `preferLogDetails`
    - `logRequireTitle` is now `requireLogTitle`
    - `moduleVars` is now `preferMatchingModuleNames`
    - `noApiCallInDefine` is now `noRefusedModuleScopeCalls`
    - `noBrowserGlobals` is now `noUnavailableServerGlobals`
    - `noDynamicRequire` is now `noDynamicModulePath`
    - `noEmptyEntryPoints` is now `noCommentOnlyEntryPoints`
    - `noInnerHtml` is now `noUnsanitizedHtml`
    - `noInsecureHttpsUrl` is now `noPlainHttpUrl`
    - `noInvalidModules` is now `noUnknownModules`
    - `noMapReduceSearchResults` is now `noGetRangeAsInputData`
    - `noRecordInLoop` is now `noLookupInLoop`
    - `noRequireInsteadOfDefine` is now `requireDefine`
    - `noServerPromiseUnsupported` is now `noUnsupportedServerPromise`
    - `preferCreateColumnOptions` is now `noPositionalCreateColumn`
    - `preferEntryPointInit` is now `noModuleScopeInit`
    - `preferLookupFields` is now `noRecordLoadForLookup`
    - `preferSubmitFields` is now `noRecordLoadForFieldUpdate`
    - `preferUserEventTypeEnum` is now `requireUserEventTypeEnum`
    - `requireApiVersion21` is now `preferLibraryApiVersion`
* **rules:** 9 rules are deleted. Biome stops with an error on a deleted name, so remove it from your config's plugins:
    - `noGlobalShadowing`: use Biome's `noShadow`, now on in `recommended` and `strict`
    - `noServerConsole`: use `noUnavailableServerGlobals`, which reports `console` in server scripts
    - `requireLogModule` and `requireUtilModule`: use `noMissingModules`
    - `noLogModule` and `noUtilModule`: no replacement; load `N/log` and `N/util`
    - `preferUtilTypeChecks`: use Biome's `useIsArray` for arrays, on in `recommended` and `strict`; the other type checks have no replacement
    - `preferUtilEach`: turn on Biome's `noForEach` if you want it
    - `preferUtilExtend`: turn on Biome's `useObjectSpread` if you want it
* **presets:** the `all` preset is now `strict`, with no alias. Change `configs/all` to `configs/strict` in `extends`, and `presets/all` to `presets/strict` in `plugins`.
* **presets:** `configs/recommended` and `configs/strict` turn on other Biome rules:
    - on as warnings: `noShadow`, `noEmptyBlockStatements` and `noUnusedFunctionParameters` (1.x turned the last one off)
    - on at Biome's own defaults: `noSecrets` (`info`, which does not fail a run)
    - no longer on: the nursery rules `noImpliedEval` (both configs) and `useIncludes` (`strict`)
* **noMissingModules:** reports only `crypto` (error), and `log` and `util` (warnings, new in `recommended`). Biome's `noUndeclaredVariables`, on in `recommended` and `strict`, reports the other module names.
* **noSuiteScript1Api:** no longer reports bare `nlapi*` and `nlobj*` names, which Biome's `noUndeclaredVariables` reports, or anything in a file that `noUntaggedSuiteScript1` reports.
* **noUnavailableServerGlobals:** (`noBrowserGlobals` in 1.x) reports 123 missing globals as errors, `console` included. It no longer reports `alert`, which Biome's `noAlert` covers, or code a server never reaches because it first checks for a missing global.
* **noExtraParams:** no longer reports an extra parameter that nothing uses. Biome's `noUnusedFunctionParameters`, now on in `recommended` and `strict`, does.
* **noCommentOnlyEntryPoints:** (`noEmptyEntryPoints` in 1.x) leaves an empty body to Biome's `noEmptyBlockStatements`, now on in `recommended` and `strict`, and `saveRecord` and `validate*` functions to `requireClientValidateReturn`.
* **requireClientValidateReturn:** reports, as an error, a `saveRecord` or `validate*` function that returns a value on some paths only. Return true or false on every path. It no longer reports one that always throws.
* **preferLibraryApiVersion:** (`requireApiVersion21` in 1.x) no longer reports scripts or old, empty or invalid tags. `requireApiVersion`, `noOldApiVersion` and `requireValidApiVersion` report those.

### Features

* **noCommentOnlyEntryPoints:** report only a body that holds nothing but comments ([#313](https://github.com/nemchik/biome-plugin-suitescript/issues/313)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noDynamicModulePath:** report a computed path passed to the `require` that `define` provides, whatever its name; accept a path fixed in a `const`, a list or a plain template, and a project's own `require` ([#312](https://github.com/nemchik/biome-plugin-suitescript/issues/312)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noExtraDeps:** report only `N/` modules, and accept a rest parameter ([#312](https://github.com/nemchik/biome-plugin-suitescript/issues/312)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noExtraParams:** report only the extra parameters a module uses, destructured ones included ([#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noHardcodedAccountUrls:** name a hard-coded access value (`h=` or `ns-at=`) in a NetSuite URL, also when the URL is built from parts ([#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noHardcodedSecrets:** skip `custsecret_` script IDs ([#314](https://github.com/nemchik/biome-plugin-suitescript/issues/314)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noLookupInLoop:** also report `search.lookupFields` and a module loaded under another name; skip a lookup that a loop runs once, and a variable that only shares a module's name ([#314](https://github.com/nemchik/biome-plugin-suitescript/issues/314)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noMissingModules:** report only `N/crypto`, `N/log` and `N/util`, once per file each ([#309](https://github.com/nemchik/biome-plugin-suitescript/issues/309)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noModuleExtensions:** also check `require()`, and skip web addresses ([#312](https://github.com/nemchik/biome-plugin-suitescript/issues/312)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noModuleScopeInit:** accept `search.createColumn()` and `error.create()` ([#314](https://github.com/nemchik/biome-plugin-suitescript/issues/314)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noStackInResponse:** also report a caught error that a RESTlet returns as text, such as `String(e)`, and `e.toString()` written to a response; skip text that is only tested, used as a key or logged ([#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noSuiteScript1Api:** report an untagged 1.0 file once, through `noUntaggedSuiteScript1` ([#293](https://github.com/nemchik/biome-plugin-suitescript/issues/293)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noToSource:** also report client scripts ([#314](https://github.com/nemchik/biome-plugin-suitescript/issues/314)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noUnavailableServerGlobals:** report `console` and every other global a server was found to lack ([#311](https://github.com/nemchik/biome-plugin-suitescript/issues/311)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noUnknownModuleMember:** report a misspelled name in `import { ... } from "N/record"` ([#312](https://github.com/nemchik/biome-plugin-suitescript/issues/312)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **preferLibraryApiVersion:** report only a library with no `@NApiVersion` ([#314](https://github.com/nemchik/biome-plugin-suitescript/issues/314)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **preferMatchingModuleNames:** accept one leading underscore ([#312](https://github.com/nemchik/biome-plugin-suitescript/issues/312)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **presets:** add `noGetRangeAsInputData`, `noHardcodedAccountUrls`, `noHardcodedInternalIds`, `noLookupInLoop`, `noModuleExtensions`, `noModuleScopeInit`, `noPositionalCreateColumn`, `noRecordLoadForFieldUpdate`, `noRecordLoadForLookup`, `requireLogTitle` and `requireUserEventTypeEnum` to `recommended`, as warnings ([#315](https://github.com/nemchik/biome-plugin-suitescript/issues/315)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **presets:** add `preferLibraryApiVersion`, opt-in in 1.x, to `strict` as a warning ([#315](https://github.com/nemchik/biome-plugin-suitescript/issues/315)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **presets:** change which of Biome's own rules the configs turn on ([#308](https://github.com/nemchik/biome-plugin-suitescript/issues/308)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **presets:** rename the `all` preset to `strict` ([#322](https://github.com/nemchik/biome-plugin-suitescript/issues/322)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* release 2.0, with one policy for every rule's name, level and preset ([#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **requireClientValidateReturn:** report a validator that can end without a value, also one written under another name ([#313](https://github.com/nemchik/biome-plugin-suitescript/issues/313)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **requireLogTitle:** also report an empty, `null` or `undefined` title; skip an options object with a spread ([#314](https://github.com/nemchik/biome-plugin-suitescript/issues/314)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **rules:** delete 9 rules ([#308](https://github.com/nemchik/biome-plugin-suitescript/issues/308), [#309](https://github.com/nemchik/biome-plugin-suitescript/issues/309), [#311](https://github.com/nemchik/biome-plugin-suitescript/issues/311)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **rules:** rename 21 rules so each name says what it wants ([#307](https://github.com/nemchik/biome-plugin-suitescript/issues/307)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))


### Bug Fixes

* **noDynamicSuiteQL:** accept a long query joined from fixed strings ([#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noModuleExtensions:** make the fix unsafe, because removing `.js` in one file can break another; apply it with `--write --unsafe` ([#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noRecordLoadForLookup:** skip a load that reads a field `search.lookupFields` refuses ([#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **noUnsanitizedHtml:** accept HTML built from variables that only ever hold fixed text ([#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **rules:** name a call split over several lines on one line in messages ([#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **rules:** no longer count a TypeScript `this` parameter as the first parameter, so rules match the right module or context ([#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))
* **rules:** read the default name in `import record, { Type } from "N/record"`, so more calls are checked ([#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305)) ([455814e](https://github.com/nemchik/biome-plugin-suitescript/commit/455814eddba309cb3de0a9d3722682e3b4f33a8c))

## [1.1.1](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v1.1.0...biome-plugin-suitescript-v1.1.1) (2026-12-22)


### Bug Fixes

* **rules:** keep noModuleExtensions to define's own dependency list ([#303](https://github.com/nemchik/biome-plugin-suitescript/issues/303)) ([9d486bd](https://github.com/nemchik/biome-plugin-suitescript/commit/9d486bdc00fe1d70a98b83d82a6a9332fdc19a7c))

## [1.1.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v1.0.0...biome-plugin-suitescript-v1.1.0) (2026-12-21)


### Features

* **minimal:** add noAmdNameInScript, noApiCallInDefine, noSuiteScript20SyntaxError, noSuiteScript21OnlyDependency, noUnknownModuleDependency, noUnsupportedScriptType, requireDefineInScript, requireEntryPoint and requireValidApiVersion (all error); each can fail CI on dead or broken files ([#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **minimal:** configs/minimal sets "preset": "none", so Biome's own recommended rules are off in it ([#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **minimal:** remove noExtraDeps and noExtraParams (both stay in recommended) and noInvalidModules (its minimal part is now noUnknownModuleDependency) ([#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **minimal:** report only files NetSuite cannot run, each failure verified in the sandbox (ADR 0016) ([#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **noAmdName:** the rule moved from Grit to TypeScript to read @NScriptType and no longer offers a safe fix ([#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **noApiCallInDefine:** reports more than noModuleScopeApiCalls did: search.create, runtime.getCurrentUser(), runtime.envType, format.format, log.*, and record.Type in 2.1 scripts and libraries, and it checks libraries and client scripts ([#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **rules:** read ES-module sources in the minimal rules that read define ([#285](https://github.com/nemchik/biome-plugin-suitescript/issues/285)) ([6ed8258](https://github.com/nemchik/biome-plugin-suitescript/commit/6ed8258be28905e806d30317663832dc3bac8ac3))
* **rules:** report a nested define in a server script's factory in minimal ([#291](https://github.com/nemchik/biome-plugin-suitescript/issues/291)) ([8f144a5](https://github.com/nemchik/biome-plugin-suitescript/commit/8f144a5a334719ace8de7d1e7b98902c7baf61c6))
* **rules:** split rules move findings to a new rule; if you enable the old rule by name, enable the new one too: noInvalidModules to noUnknownModuleDependency, requireApiVersion to requireValidApiVersion, requireScriptType to noUnsupportedScriptType, noModernSyntaxInSuiteScript20 to noSuiteScript20SyntaxError, noSuiteScript21OnlyModule to noSuiteScript21OnlyDependency, entryPoints to requireEntryPoint, noModuleScopeApiCalls and preferEntryPointInit to noApiCallInDefine, noAmdName to noAmdNameInScript, noRequireInsteadOfDefine to requireDefineInScript ([#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))


### Bug Fixes

* **lib:** read each file by its first define, in one classify module ([#283](https://github.com/nemchik/biome-plugin-suitescript/issues/283)) ([1ecaff0](https://github.com/nemchik/biome-plugin-suitescript/commit/1ecaff08f59c116dfb98c8fcad50decb16ae2627))
* **noInvalidModules:** the N/plugins modules get the same type-only message, and a plain import of one in a .ts file is left to Biome's useImportType ([#265](https://github.com/nemchik/biome-plugin-suitescript/issues/265)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **noModernSyntaxInSuiteScript20:** no longer reports destructuring written in full, which a 2.0 script runs (verified) ([#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **noModuleScopeApiCalls:** no longer reports calls in class constructors, instance fields, getters, setters or destructuring defaults, which do not run while the define callback runs ([#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **noUnknownModuleDependency:** N/plugins/glPlugin, N/plugins/fiConnectivityPlugin and N/plugins/fiParserPlugin are reported as type-only modules in every file (verified refused in a Suitelet, a library and a running Custom GL Lines plug-in) ([#265](https://github.com/nemchik/biome-plugin-suitescript/issues/265)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **noUnsupportedScriptType:** a 2.1 file tagged EmailCapturePlugin, BankStatementParserPlugin, PlatformExtensionPlugin or BankConnectivityPlugin fails minimal even if an older version of the plug-in still runs; update, replace or retire it (see the adoption guide) ([#265](https://github.com/nemchik/biome-plugin-suitescript/issues/265)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))
* **oracle-doc:** accept any Oracle help page id ([#278](https://github.com/nemchik/biome-plugin-suitescript/issues/278)) ([ad6c899](https://github.com/nemchik/biome-plugin-suitescript/commit/ad6c899e97bf0a12ddd55b3ab409e719706fd6a3))
* **requireScriptType:** accept every script type an Oracle source or a verification shows to exist, even one that needs an account feature: ConsolidatedRateAdjustorPlugin, PromotionsPlugin, ShippingPartnersPlugin, AdvancedRevRecPlugin, WebApplication, FiConnectivityPlugin, FiParserPlugin, ocrplugin and plugintype (example and testplugin are still reported) ([#265](https://github.com/nemchik/biome-plugin-suitescript/issues/265)) ([c169b82](https://github.com/nemchik/biome-plugin-suitescript/commit/c169b82fd79c844750b9404fc7ab15ecec74c45c))


### Reverts

* undo [#260](https://github.com/nemchik/biome-plugin-suitescript/issues/260) (per-rule rule data), merged by accident ([#261](https://github.com/nemchik/biome-plugin-suitescript/issues/261)) ([54824db](https://github.com/nemchik/biome-plugin-suitescript/commit/54824db3a0a71636507978c1fedcfb16d92cfc23))

## [1.0.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v0.6.0...biome-plugin-suitescript-v1.0.0) (2026-12-18)


### ⚠ BREAKING CHANGES

* release 1.0 changes rule levels and presets. Rules raised in severity:
    - noBlockedHttpsHeader: warn -> error
    - noClientLog: warn -> error (and out of all: now opt-in)
    - noDynamicRequire: warn -> error
    - noDynamicSuiteQL: warn -> error
    - noHardcodedAuthPasswords: warn -> error
    - noInnerHtml: warn -> error
    - noInsecureCookie (opt-in): warn -> error
    - noLocationHeader (opt-in): warn -> error
    - noPostMessageWildcard: warn -> error
    - noServerConsole: warn -> error
    - noWeakHash: warn -> error
    - noWildcardCors: warn -> error
    - requireClientValidateReturn: warn -> error
    - requireCustpagePrefix: warn -> error
    - requireEachReturn: warn -> error
    - requireOrderByForPagedSuiteQL: warn -> error
    Existing rules added to a preset:
    - noServerConsole: all -> recommended, all
    - noStackInResponse: none -> recommended, all
    - noWeakHash: none -> recommended, all
    - Biome noUndeclaredVariables (error): none -> configs/recommended, configs/all
    - Biome noAlert (warn): none -> configs/recommended, configs/all
    New rules in recommended and all (error): noDeprecatedMember, noEntryPointPositionalParams,
    noErrorStringify, noFindLineGreaterThanZero, noInvalidJsonLiteral, noMixedRecordMode,
    noModernSyntaxInSuiteScript20, noOneBasedSublistLoop, noRestletStringReturn, noSensitiveLog,
    noServerPromiseUnsupported, noStringCryptoKey, noSubrecordCommit, noSuiteQLLimit,
    noSuiteScript21OnlyModule, noToSource, noWeakOriginCheck, requireApiVersion,
    requireArrayOption, requireScriptType
    New rules in recommended and all (warn): noErrorInstanceof, noOldApiVersion,
    noServerLocaleDateString, noUntaggedSuiteScript1
    New rules in all (warn): noHardcodedAccountUrls, noHardcodedInternalIds,
    preferCreateColumnOptions, preferEntryPointInit, preferLookupFields, preferSubmitFields,
    preferUserEventTypeEnum
    New opt-in rules: noInsecureRandom (error), noRequestDrivenAccess (error),
    noPublicSavedSearch (warn), noUnsafeCsp (warn), requireApiVersion21 (warn)
    Lowered or removed:
    - noGlobalShadowing: error -> warn
    - noModuleExtensions: error -> warn, recommended -> all
    - moduleVars, logRequireTitle: recommended -> all
    - noClientLog: all -> opt-in (it guesses)
    - noBlockedHttpsHeader: no longer reports JSESSIONID
    - noNativeIterators: removed
    - The tag-checker CLI (bin, check, generate, config file and schema) is removed;
      the tag checks are the rules requireApiVersion, noOldApiVersion and requireScriptType.
    - Peer dependency: @biomejs/biome ^2.6.9

### Features

* oracle-doc, verify permission rules, AGENTS.md trim, switch prompts ([#102](https://github.com/nemchik/biome-plugin-suitescript/issues/102)) ([aa27d94](https://github.com/nemchik/biome-plugin-suitescript/commit/aa27d945219c701d1b4094004970e0011a3f1fab))
* release 1.0 ([#238](https://github.com/nemchik/biome-plugin-suitescript/issues/238)) ([7931746](https://github.com/nemchik/biome-plugin-suitescript/commit/7931746d096f2a617ec7968f6bcf12109e4cb663))
* run verification through the suitescript-verify package ([#134](https://github.com/nemchik/biome-plugin-suitescript/issues/134)) ([02f713c](https://github.com/nemchik/biome-plugin-suitescript/commit/02f713c98c4ec20deac438ce584ea3f826e57e09))


### Bug Fixes

* accept the SuiteCloud SDK license in ci and code-quality, skip scripts elsewhere ([#113](https://github.com/nemchik/biome-plugin-suitescript/issues/113)) ([e303549](https://github.com/nemchik/biome-plugin-suitescript/commit/e303549346fa66949a9eb111dac3b73460d92a32))
* add member gaps so noUnknownModuleMember accepts util.isAsyncFunction ([#75](https://github.com/nemchik/biome-plugin-suitescript/issues/75)) ([#108](https://github.com/nemchik/biome-plugin-suitescript/issues/108)) ([01d9d6a](https://github.com/nemchik/biome-plugin-suitescript/commit/01d9d6a98629e11b8d75eb6ace1d65d9c49589f1))
* **deps:** update dependency oxc-parser to ^0.158.0 ([#121](https://github.com/nemchik/biome-plugin-suitescript/issues/121)) ([b38142a](https://github.com/nemchik/biome-plugin-suitescript/commit/b38142a2077e3d4f905ba576aa6d668cbf33fddd))
* **deps:** update dependency oxc-parser to ^0.159.0 ([#149](https://github.com/nemchik/biome-plugin-suitescript/issues/149)) ([9fcea78](https://github.com/nemchik/biome-plugin-suitescript/commit/9fcea78ee8d0b76430df0b6e47106300cd7b18fc))
* **deps:** update dependency oxc-parser to ^0.160.0 ([#158](https://github.com/nemchik/biome-plugin-suitescript/issues/158)) ([762dfca](https://github.com/nemchik/biome-plugin-suitescript/commit/762dfca6a1c5ff88742972fb0bc1035259a360f0))
* **deps:** update dependency oxc-parser to ^0.161.0 ([#171](https://github.com/nemchik/biome-plugin-suitescript/issues/171)) ([61a87e3](https://github.com/nemchik/biome-plugin-suitescript/commit/61a87e3f02c390b406d4350782e55cd44bc214e8))
* **deps:** update dependency oxc-parser to ^0.162.0 ([#183](https://github.com/nemchik/biome-plugin-suitescript/issues/183)) ([0d41058](https://github.com/nemchik/biome-plugin-suitescript/commit/0d410580fb8162f7fb39de668dbb852608e77283))
* hash the skills with LF endings on every platform ([#117](https://github.com/nemchik/biome-plugin-suitescript/issues/117)) ([02591c6](https://github.com/nemchik/biome-plugin-suitescript/commit/02591c6487a941c50abc2f688b95315caacf5446))
* stop the skills sync writing agent/skills on CI ([#115](https://github.com/nemchik/biome-plugin-suitescript/issues/115)) ([9574498](https://github.com/nemchik/biome-plugin-suitescript/commit/9574498c1ee98445447f059e40fbbb8beaf5f4c6))
* use ast(..., { semantic: true }) for Biome 2.6.7 ([#132](https://github.com/nemchik/biome-plugin-suitescript/issues/132)) ([d38083d](https://github.com/nemchik/biome-plugin-suitescript/commit/d38083d534b33ffec1bfc4a8b0d865bf45e79d7f))

## [0.6.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v0.5.0...biome-plugin-suitescript-v0.6.0) (2026-11-08)


### Features

* add noServerConsole rule ([#65](https://github.com/nemchik/biome-plugin-suitescript/issues/65)) ([ea2e14d](https://github.com/nemchik/biome-plugin-suitescript/commit/ea2e14d3afaecf6e4d3e50b3c415e1110ac89aab))
* add preferUtil rules and a requireUtilModule / noUtilModule pair ([#77](https://github.com/nemchik/biome-plugin-suitescript/issues/77)) ([6b07505](https://github.com/nemchik/biome-plugin-suitescript/commit/6b07505d67bfaa26739ddd36e6b9a598589f433f))
* run verification probes in a sandbox through a RESTlet runner ([#78](https://github.com/nemchik/biome-plugin-suitescript/issues/78)) ([76e889b](https://github.com/nemchik/biome-plugin-suitescript/commit/76e889be8afc14c89c6c0ac232c67609018fac2d))


### Bug Fixes

* **deps:** update dependency oxc-parser to ^0.157.0 ([#84](https://github.com/nemchik/biome-plugin-suitescript/issues/84)) ([64af138](https://github.com/nemchik/biome-plugin-suitescript/commit/64af13822e86cec733a005852a755bbe75dec9e0))

## [0.5.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v0.4.0...biome-plugin-suitescript-v0.5.0) (2026-11-04)


### Features

* add a rule scaffold (npm run new-rule) ([#51](https://github.com/nemchik/biome-plugin-suitescript/issues/51)) ([fc04994](https://github.com/nemchik/biome-plugin-suitescript/commit/fc049949f8ad51a3bc77468d53f238c57f76e14b))

## [0.4.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v0.3.0...biome-plugin-suitescript-v0.4.0) (2026-11-04)


### Features

* add Oracle's and Matt Pocock's agent skills to the repo ([#36](https://github.com/nemchik/biome-plugin-suitescript/issues/36)) ([1f62141](https://github.com/nemchik/biome-plugin-suitescript/commit/1f62141d1a82e5d7ba57db2c0ce524276fca0f2c))

## [0.3.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v0.2.0...biome-plugin-suitescript-v0.3.0) (2026-11-03)


### Features

* add native Biome configs and rules from a full read of Oracle's sources ([#21](https://github.com/nemchik/biome-plugin-suitescript/issues/21)) ([40d0243](https://github.com/nemchik/biome-plugin-suitescript/commit/40d024384e6483c238ec5f8692ea67d733e465c7))
* add rules generated from the type definitions for plain JavaScript projects ([#32](https://github.com/nemchik/biome-plugin-suitescript/issues/32)) ([8b147b3](https://github.com/nemchik/biome-plugin-suitescript/commit/8b147b3d32ba1ef72f84982cce60524b1c71f881))

## [0.2.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v0.1.1...biome-plugin-suitescript-v0.2.0) (2026-11-02)


### Features

* add rules drawn from Oracle's agent skills ([#12](https://github.com/nemchik/biome-plugin-suitescript/issues/12)) ([07dd1ca](https://github.com/nemchik/biome-plugin-suitescript/commit/07dd1ca92acac22d73fbb6446595fc81f4a4929f))
* add rules drawn from Oracle's script type and module pages ([#16](https://github.com/nemchik/biome-plugin-suitescript/issues/16)) ([a0c46c2](https://github.com/nemchik/biome-plugin-suitescript/commit/a0c46c2f9eee6e04adf35f66f0c9d88a5c5b452e))
* add rules drawn from Oracle's SuiteScript documentation ([#14](https://github.com/nemchik/biome-plugin-suitescript/issues/14)) ([adbfde2](https://github.com/nemchik/biome-plugin-suitescript/commit/adbfde2b44afd5ea7a01789d778af12d6b7dc62c))
* add the opt-in noHardcodedSecrets rule ([#15](https://github.com/nemchik/biome-plugin-suitescript/issues/15)) ([d36a5ee](https://github.com/nemchik/biome-plugin-suitescript/commit/d36a5ee22671459f421c032aaec76551195c362f))

## [0.1.1](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v0.1.0...biome-plugin-suitescript-v0.1.1) (2026-11-02)


### Bug Fixes

* correct the package description to SuiteScript 2.1 ([#9](https://github.com/nemchik/biome-plugin-suitescript/issues/9)) ([3572dbe](https://github.com/nemchik/biome-plugin-suitescript/commit/3572dbe7ae1913e801baf3b6156cb4c22a7501e3))

## 0.1.0 (2026-11-02)


### Features

* add SuiteScript Biome plugins, tag checker CLI and tooling ([#1](https://github.com/nemchik/biome-plugin-suitescript/issues/1)) ([9222ca6](https://github.com/nemchik/biome-plugin-suitescript/commit/9222ca643c2b6951c59ec589d72c3ca633a4c0f5))
