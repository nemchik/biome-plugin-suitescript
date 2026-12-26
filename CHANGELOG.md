# Changelog

## [2.2.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v2.1.3...biome-plugin-suitescript-v2.2.0) (2026-12-26)


### Features

* decide once per file whether it is SuiteScript ([#417](https://github.com/nemchik/biome-plugin-suitescript/issues/417)) ([0e3d083](https://github.com/nemchik/biome-plugin-suitescript/commit/0e3d08319baf31ac467e316d87de87b9efa77231)), refs [#402](https://github.com/nemchik/biome-plugin-suitescript/issues/402)
* **rules:** read a define list whatever the factory is ([#428](https://github.com/nemchik/biome-plugin-suitescript/issues/428)) ([4041754](https://github.com/nemchik/biome-plugin-suitescript/commit/404175421e60b16ea9378da4dd585f551ee5c610)), refs [#421](https://github.com/nemchik/biome-plugin-suitescript/issues/421)
* **rules:** report cache.getCache() and getParameter() at module scope in minimal ([#424](https://github.com/nemchik/biome-plugin-suitescript/issues/424)) ([65cdb57](https://github.com/nemchik/biome-plugin-suitescript/commit/65cdb575aa85d549f8f5d238781b44d86f5739ba)), refs [#415](https://github.com/nemchik/biome-plugin-suitescript/issues/415)
* **rules:** report FETCH after a UNION in SuiteQL, which NetSuite ignores ([#422](https://github.com/nemchik/biome-plugin-suitescript/issues/422)) ([fe3fc49](https://github.com/nemchik/biome-plugin-suitescript/commit/fe3fc494f82e694fc0c16d3caf7361ba84368d90)), refs [#404](https://github.com/nemchik/biome-plugin-suitescript/issues/404)
* **rules:** report N/llm and N/sftp in a custom tool in minimal ([#420](https://github.com/nemchik/biome-plugin-suitescript/issues/420)) ([1323fa1](https://github.com/nemchik/biome-plugin-suitescript/commit/1323fa13d457a0a3977a3df06c1e4ae17267b59a)), refs [#371](https://github.com/nemchik/biome-plugin-suitescript/issues/371)
* **rules:** report OFFSET in SuiteQL, which NetSuite ignores ([#416](https://github.com/nemchik/biome-plugin-suitescript/issues/416)) ([cbdf6d8](https://github.com/nemchik/biome-plugin-suitescript/commit/cbdf6d8f44eba3fc0e32eaf58b90f853b4a01161)), refs [#400](https://github.com/nemchik/biome-plugin-suitescript/issues/400)


### Bug Fixes

* **noSuiteQLLimit:** ignore a LIMIT in a SQL comment or a quoted name ([#430](https://github.com/nemchik/biome-plugin-suitescript/issues/430)) ([7bbb2a0](https://github.com/nemchik/biome-plugin-suitescript/commit/7bbb2a0c71b45f56470a921412616951261d356a)), refs [#423](https://github.com/nemchik/biome-plugin-suitescript/issues/423)
* **requireQueryOptions:** report an inline query.create column with a formula and no type ([#425](https://github.com/nemchik/biome-plugin-suitescript/issues/425)) ([5482e68](https://github.com/nemchik/biome-plugin-suitescript/commit/5482e6859406ff0d9ad32b22d07d20ad4e8d0c6f)), refs [#364](https://github.com/nemchik/biome-plugin-suitescript/issues/364)
* **rules:** read a computed option key instead of reporting the option as missing ([#431](https://github.com/nemchik/biome-plugin-suitescript/issues/431)) ([56eab72](https://github.com/nemchik/biome-plugin-suitescript/commit/56eab7254051fb45aa6dfd2c92f62ed1bed4ae08)), refs [#427](https://github.com/nemchik/biome-plugin-suitescript/issues/427)
* **rules:** stop checking query.Type and i18n.Currency members ([#419](https://github.com/nemchik/biome-plugin-suitescript/issues/419)) ([00c9ec1](https://github.com/nemchik/biome-plugin-suitescript/commit/00c9ec1ff7520ecef271a767bc1f4bfcd6273671))

## [2.1.3](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v2.1.2...biome-plugin-suitescript-v2.1.3) (2026-12-25)


### Bug Fixes

* **rules:** say that a UNION must go in a subquery before its rows can be limited ([#407](https://github.com/nemchik/biome-plugin-suitescript/issues/407)) ([605037f](https://github.com/nemchik/biome-plugin-suitescript/commit/605037ff728e2bc521eaaf71da187e4660b124ab)), refs [#403](https://github.com/nemchik/biome-plugin-suitescript/issues/403)
* **rules:** stop noInvalidEnumMember reporting 71 enum names that exist ([#409](https://github.com/nemchik/biome-plugin-suitescript/issues/409)) ([e5f64ec](https://github.com/nemchik/biome-plugin-suitescript/commit/e5f64ecd2ad5d75a2e2b06b6a9fcbfbfe927d3ba)), refs [#406](https://github.com/nemchik/biome-plugin-suitescript/issues/406)

## [2.1.2](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v2.1.1...biome-plugin-suitescript-v2.1.2) (2026-12-25)


### Bug Fixes

* **rules:** do not report client script properties or a stack that no run sets or sends ([#397](https://github.com/nemchik/biome-plugin-suitescript/issues/397)) ([d62035c](https://github.com/nemchik/biome-plugin-suitescript/commit/d62035c44d91da3a97d85136e11b0c4cb6d5f4e9))
* **rules:** do not report the project's own objects for a method named like NetSuite's ([#396](https://github.com/nemchik/biome-plugin-suitescript/issues/396)) ([4fc080c](https://github.com/nemchik/biome-plugin-suitescript/commit/4fc080c01340d20c2808c68d79f5c0c2b6807e4b)), refs [#390](https://github.com/nemchik/biome-plugin-suitescript/issues/390)
* **rules:** report N/https, N/crypto, N/search, N/query and N/render mistakes only on those modules ([#395](https://github.com/nemchik/biome-plugin-suitescript/issues/395)) ([614111c](https://github.com/nemchik/biome-plugin-suitescript/commit/614111c6cf2c4a6c94c4dcbcf8edfe66d42fadc3))
* **rules:** stop checking a define parameter as its module after it is given another value ([#393](https://github.com/nemchik/biome-plugin-suitescript/issues/393)) ([4cd2632](https://github.com/nemchik/biome-plugin-suitescript/commit/4cd26320e0fcf14dd229e165d94cf9c4c3255120))


### Performance Improvements

* **rules:** lint scripts with many log calls, early returns or long call chains faster, and no longer fail on deeply nested code ([#394](https://github.com/nemchik/biome-plugin-suitescript/issues/394)) ([9604eca](https://github.com/nemchik/biome-plugin-suitescript/commit/9604ecaa1f7edc03ebfbaef041dcf7b2e60a4cf9))

## [2.1.1](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v2.1.0...biome-plugin-suitescript-v2.1.1) (2026-12-25)


### Bug Fixes

* **noEntryPointPositionalParams:** do not call a parameter undefined when the script can give it a value ([#387](https://github.com/nemchik/biome-plugin-suitescript/issues/387)) ([3605afc](https://github.com/nemchik/biome-plugin-suitescript/commit/3605afc19fa394712be0796d2a2403650db4173e)), refs [#385](https://github.com/nemchik/biome-plugin-suitescript/issues/385)
* **rules:** report a missing query, form or response option only on an object of that module, not on any method with the same name ([#389](https://github.com/nemchik/biome-plugin-suitescript/issues/389)) ([5000b67](https://github.com/nemchik/biome-plugin-suitescript/commit/5000b674594c6175e16407a025a26dbbc1546217)), refs [#384](https://github.com/nemchik/biome-plugin-suitescript/issues/384)


### Performance Improvements

* **configs:** lint long files about a third faster with the recommended and strict configs ([#388](https://github.com/nemchik/biome-plugin-suitescript/issues/388)) ([a0df90b](https://github.com/nemchik/biome-plugin-suitescript/commit/a0df90beca192f109a6e3188fc3773546d338097))

## [2.1.0](https://github.com/nemchik/biome-plugin-suitescript/compare/biome-plugin-suitescript-v2.0.0...biome-plugin-suitescript-v2.1.0) (2026-12-24)


### Features

* **deps:** need Biome 2.6.10 or later ([#383](https://github.com/nemchik/biome-plugin-suitescript/issues/383)) ([f525b97](https://github.com/nemchik/biome-plugin-suitescript/commit/f525b97c78ecba90e1c5ec46418a718512779f98))
* **noModuleExtensions:** report a built-in module's .js name as an error, not as an unknown module ([#366](https://github.com/nemchik/biome-plugin-suitescript/issues/366)) ([6effde0](https://github.com/nemchik/biome-plugin-suitescript/commit/6effde0ea6828fb3241ce98190fe40dad79f9753)), refs [#361](https://github.com/nemchik/biome-plugin-suitescript/issues/361)
* **rules:** read re-exports in the 2.1-only module rules ([282c406](https://github.com/nemchik/biome-plugin-suitescript/commit/282c40689fa7cfcf5df538be88e9afdebac065e9))


### Bug Fixes

* **noRecordLoadForLookup:** leave a load that reads a field a lookup refuses ([#369](https://github.com/nemchik/biome-plugin-suitescript/issues/369)) ([adf3e7c](https://github.com/nemchik/biome-plugin-suitescript/commit/adf3e7c15e372fac508cdce2c0f051b534606c23)), refs [#363](https://github.com/nemchik/biome-plugin-suitescript/issues/363)
* **noWrongScriptTypeModules:** allow N/http and N/https in custom tools ([#370](https://github.com/nemchik/biome-plugin-suitescript/issues/370)) ([711ce59](https://github.com/nemchik/biome-plugin-suitescript/commit/711ce59f1ea43ec1887b66715c8b544a66707b45))
* **requireEntryPoint:** read a return inside an if or another nested statement ([#354](https://github.com/nemchik/biome-plugin-suitescript/issues/354)) ([8ec8a93](https://github.com/nemchik/biome-plugin-suitescript/commit/8ec8a93f25913f31fddff101b26c63309afb70a6)), refs [#344](https://github.com/nemchik/biome-plugin-suitescript/issues/344)
* **requireEntryPoint:** read the names a chained assignment sets ([#365](https://github.com/nemchik/biome-plugin-suitescript/issues/365)) ([1f83509](https://github.com/nemchik/biome-plugin-suitescript/commit/1f83509684e0bdabafbf54d183c06e8ad194504f)), refs [#359](https://github.com/nemchik/biome-plugin-suitescript/issues/359)
* **requireOptions:** do not ask for the params option of url.format ([#367](https://github.com/nemchik/biome-plugin-suitescript/issues/367)) ([be7ab71](https://github.com/nemchik/biome-plugin-suitescript/commit/be7ab7140abba5bd9c076ecd24774a06259262e4)), refs [#362](https://github.com/nemchik/biome-plugin-suitescript/issues/362)
* **requireScriptType:** tell an untagged script from a library when a return cannot be read ([#373](https://github.com/nemchik/biome-plugin-suitescript/issues/373)) ([7d1747c](https://github.com/nemchik/biome-plugin-suitescript/commit/7d1747cd77e6b9dbda77dba53cb77fc1af8c282d)), refs [#360](https://github.com/nemchik/biome-plugin-suitescript/issues/360)
* **rules:** check a define's named factory, and only the first of two identical defines ([#336](https://github.com/nemchik/biome-plugin-suitescript/issues/336)) ([f854797](https://github.com/nemchik/biome-plugin-suitescript/commit/f85479797e9b0ec3171fb84d3f426be603ec2aae)), refs [#286](https://github.com/nemchik/biome-plugin-suitescript/issues/286) [#287](https://github.com/nemchik/biome-plugin-suitescript/issues/287)
* **rules:** do not crash on a long concatenation, call chain or nested expression ([#378](https://github.com/nemchik/biome-plugin-suitescript/issues/378)) ([83d2675](https://github.com/nemchik/biome-plugin-suitescript/commit/83d26756a590385294a53ff4ed45a92571208c09))
* **rules:** do not mistake a local variable for the module whose name it reuses, or fail on calls like toString() ([#381](https://github.com/nemchik/biome-plugin-suitescript/issues/381)) ([423a68b](https://github.com/nemchik/biome-plugin-suitescript/commit/423a68b0e0ce8761f6c91af9a9d7a5512a22c385))
* **rules:** find an entry point returned under another name, and read its parameter the same way in every rule ([#368](https://github.com/nemchik/biome-plugin-suitescript/issues/368)) ([02f01ae](https://github.com/nemchik/biome-plugin-suitescript/commit/02f01aebd37c5169e0e2849127bdc60a55c380ed)), refs [#343](https://github.com/nemchik/biome-plugin-suitescript/issues/343) [#351](https://github.com/nemchik/biome-plugin-suitescript/issues/351)
* **rules:** leave module-scope calls that may not run and what class members hold ([#377](https://github.com/nemchik/biome-plugin-suitescript/issues/377)) ([d0d85c8](https://github.com/nemchik/biome-plugin-suitescript/commit/d0d85c857799e259d085b0340353c1317c378e29))
* **rules:** leave what a class member returns and a value that is only tested ([#376](https://github.com/nemchik/biome-plugin-suitescript/issues/376)) ([5dae4af](https://github.com/nemchik/biome-plugin-suitescript/commit/5dae4af6ac7add0e7ac84e8bfea86cb481179d9d))
* **rules:** lint large files several times faster ([#380](https://github.com/nemchik/biome-plugin-suitescript/issues/380)) ([43268ee](https://github.com/nemchik/biome-plugin-suitescript/commit/43268ee70d70fd50b1ab25a12b3661d964cceecf))
* **rules:** read a default import beside type-only names as a module load ([282c406](https://github.com/nemchik/biome-plugin-suitescript/commit/282c40689fa7cfcf5df538be88e9afdebac065e9))
* **rules:** read an ES module that only re-exports N/ modules as SuiteScript ([282c406](https://github.com/nemchik/biome-plugin-suitescript/commit/282c40689fa7cfcf5df538be88e9afdebac065e9))
* **rules:** report a library's 2.1 syntax once, on its @NApiVersion tag ([#339](https://github.com/nemchik/biome-plugin-suitescript/issues/339)) ([27147b9](https://github.com/nemchik/biome-plugin-suitescript/commit/27147b90c7ed8cf1b0d651cd3c1a15056bdb9f8c))
* **rules:** report calls that are split over several lines ([#342](https://github.com/nemchik/biome-plugin-suitescript/issues/342)) ([e9f7ec2](https://github.com/nemchik/biome-plugin-suitescript/commit/e9f7ec214f01393963f26835d8ecd5cf023b05bf))
* **rules:** report module-scope calls when a name is reused elsewhere, and stop slowing down on long call chains ([#357](https://github.com/nemchik/biome-plugin-suitescript/issues/357)) ([c991a96](https://github.com/nemchik/biome-plugin-suitescript/commit/c991a964009bfa1b4b00ca9f86cb3f8f51aa0339)), refs [#346](https://github.com/nemchik/biome-plugin-suitescript/issues/346)
* **rules:** resolve modules faster, report log beside a declared global, and survive long expressions ([#375](https://github.com/nemchik/biome-plugin-suitescript/issues/375)) ([cc48b04](https://github.com/nemchik/biome-plugin-suitescript/commit/cc48b045ca06ce8a3864430beb6bcdd39d2cd2f2))
* **rules:** say a client-only module is only supported in client scripts ([#348](https://github.com/nemchik/biome-plugin-suitescript/issues/348)) ([a7822d9](https://github.com/nemchik/biome-plugin-suitescript/commit/a7822d9cb84cba11c3dd48bcda313c1b9987d3fa))
* **rules:** skip a file with its own define, and answer each module form question once ([#358](https://github.com/nemchik/biome-plugin-suitescript/issues/358)) ([076dabb](https://github.com/nemchik/biome-plugin-suitescript/commit/076dabb379f59b086d51ca24a6691d135203e413)), refs [#345](https://github.com/nemchik/biome-plugin-suitescript/issues/345) [#352](https://github.com/nemchik/biome-plugin-suitescript/issues/352)
* **rules:** skip ES module .js files in the 2.0 syntax rules ([#338](https://github.com/nemchik/biome-plugin-suitescript/issues/338)) ([e21044e](https://github.com/nemchik/biome-plugin-suitescript/commit/e21044eb566157771b207bb1f268577558554f8d))
* **rules:** stop reading a top-level `import type` as a module load ([282c406](https://github.com/nemchik/biome-plugin-suitescript/commit/282c40689fa7cfcf5df538be88e9afdebac065e9))
* **rules:** use the shared helpers where rules repeat them ([#355](https://github.com/nemchik/biome-plugin-suitescript/issues/355)) ([29344d3](https://github.com/nemchik/biome-plugin-suitescript/commit/29344d3751f902424b18351803cf52d902cc01a6)), refs [#350](https://github.com/nemchik/biome-plugin-suitescript/issues/350)


### Performance Improvements

* **configs:** each config loads its rules from one file, so list no preset your config already extends (configs/recommended with presets/recommended), or each finding shows twice ([1c178e0](https://github.com/nemchik/biome-plugin-suitescript/commit/1c178e0840ee6e4c7ea61bdd9a9b7ee084e35c19))
* **configs:** start linting several times faster with the minimal, recommended and strict configs ([1c178e0](https://github.com/nemchik/biome-plugin-suitescript/commit/1c178e0840ee6e4c7ea61bdd9a9b7ee084e35c19))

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
