# Upgrading from 1.x to 2.0

2.0 renames 21 rules, deletes 9 and renames the `all` preset to `strict`. Biome stops with an error when your config names a rule or preset that no longer exists, so change the names first. If your config only extends `configs/minimal` or `configs/recommended`, no name in it changes.

1. If your project holds bundled or minified libraries, [leave them out](adopting-in-an-existing-project.md#bundled-libraries-and-noshadow) with `files.includes`. Biome's `noShadow`, now on in `recommended`, reports a lot in them.
2. In your Biome config, replace each name in [Old and new names](#old-and-new-names). For a deleted rule, remove the entry.
3. Check your [ignore comments](#ignore-comments). Most need no change.
4. Run Biome and read the new findings. The rest of this page says where they come from.

To roll the new findings out one folder or file at a time, see [step 2 of the adoption guide](adopting-in-an-existing-project.md#2-roll-out-one-file-or-folder-at-a-time).

## Old and new names

| 1.x                          | 2.0                                                                              | Change                                                                                                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `configs/all`                | `configs/strict`                                                                 | Renamed preset                                                                                                                                             |
| `presets/all`                | `presets/strict`                                                                 | Renamed preset                                                                                                                                             |
| `entryPoints`                | [`noInvalidEntryPoints`](rules/noInvalidEntryPoints.md)                          | Renamed                                                                                                                                                    |
| `logRequireDetails`          | [`preferLogDetails`](rules/preferLogDetails.md)                                  | Renamed                                                                                                                                                    |
| `logRequireTitle`            | [`requireLogTitle`](rules/requireLogTitle.md)                                    | Renamed                                                                                                                                                    |
| `moduleVars`                 | [`preferMatchingModuleNames`](rules/preferMatchingModuleNames.md)                | Renamed                                                                                                                                                    |
| `noApiCallInDefine`          | [`noRefusedModuleScopeCalls`](rules/noRefusedModuleScopeCalls.md)                | Renamed                                                                                                                                                    |
| `noBrowserGlobals`           | [`noUnavailableServerGlobals`](rules/noUnavailableServerGlobals.md)              | Renamed                                                                                                                                                    |
| `noDynamicRequire`           | [`noDynamicModulePath`](rules/noDynamicModulePath.md)                            | Renamed                                                                                                                                                    |
| `noEmptyEntryPoints`         | [`noCommentOnlyEntryPoints`](rules/noCommentOnlyEntryPoints.md)                  | Renamed                                                                                                                                                    |
| `noGlobalShadowing`          | Biome's [`noShadow`](https://biomejs.dev/linter/rules/no-shadow/)                | Deleted. `recommended` and `strict` turn `noShadow` on. It reports a `log` or `util` that hides the module you loaded, not one that hides only the global  |
| `noInnerHtml`                | [`noUnsanitizedHtml`](rules/noUnsanitizedHtml.md)                                | Renamed                                                                                                                                                    |
| `noInsecureHttpsUrl`         | [`noPlainHttpUrl`](rules/noPlainHttpUrl.md)                                      | Renamed                                                                                                                                                    |
| `noInvalidModules`           | [`noUnknownModules`](rules/noUnknownModules.md)                                  | Renamed                                                                                                                                                    |
| `noLogModule`                | None                                                                             | Deleted. 2.0 asks you to load `N/log` ([why](adr/0019-preference-rules-say-why-they-exist.md))                                                             |
| `noMapReduceSearchResults`   | [`noGetRangeAsInputData`](rules/noGetRangeAsInputData.md)                        | Renamed                                                                                                                                                    |
| `noRecordInLoop`             | [`noLookupInLoop`](rules/noLookupInLoop.md)                                      | Renamed                                                                                                                                                    |
| `noRequireInsteadOfDefine`   | [`requireDefine`](rules/requireDefine.md)                                        | Renamed                                                                                                                                                    |
| `noServerConsole`            | [`noUnavailableServerGlobals`](rules/noUnavailableServerGlobals.md)              | Deleted. For `console` in other files, see [Biome's `noConsole`](adopting-in-an-existing-project.md#console-and-noconsole)                                 |
| `noServerPromiseUnsupported` | [`noUnsupportedServerPromise`](rules/noUnsupportedServerPromise.md)              | Renamed                                                                                                                                                    |
| `noUtilModule`               | None                                                                             | Deleted. 2.0 asks you to load `N/util` ([why](adr/0019-preference-rules-say-why-they-exist.md))                                                            |
| `preferCreateColumnOptions`  | [`noPositionalCreateColumn`](rules/noPositionalCreateColumn.md)                  | Renamed                                                                                                                                                    |
| `preferEntryPointInit`       | [`noModuleScopeInit`](rules/noModuleScopeInit.md)                                | Renamed                                                                                                                                                    |
| `preferLookupFields`         | [`noRecordLoadForLookup`](rules/noRecordLoadForLookup.md)                        | Renamed                                                                                                                                                    |
| `preferSubmitFields`         | [`noRecordLoadForFieldUpdate`](rules/noRecordLoadForFieldUpdate.md)              | Renamed                                                                                                                                                    |
| `preferUserEventTypeEnum`    | [`requireUserEventTypeEnum`](rules/requireUserEventTypeEnum.md)                  | Renamed                                                                                                                                                    |
| `preferUtilEach`             | Biome's [`noForEach`](https://biomejs.dev/linter/rules/no-for-each/)             | Deleted. No config turns `noForEach` on: add it if you want it                                                                                             |
| `preferUtilExtend`           | Biome's [`useObjectSpread`](https://biomejs.dev/linter/rules/use-object-spread/) | Deleted. No config turns `useObjectSpread` on: add it if you want it                                                                                       |
| `preferUtilTypeChecks`       | Biome's [`useIsArray`](https://biomejs.dev/linter/rules/use-is-array/)           | Deleted. `recommended` and `strict` turn `useIsArray` on. It asks for `Array.isArray(x)`, not `util.isArray(x)`. The other type checks have no replacement |
| `requireApiVersion21`        | [`preferLibraryApiVersion`](rules/preferLibraryApiVersion.md)                    | Renamed                                                                                                                                                    |
| `requireLogModule`           | [`noMissingModules`](rules/noMissingModules.md)                                  | Deleted                                                                                                                                                    |
| `requireUtilModule`          | [`noMissingModules`](rules/noMissingModules.md)                                  | Deleted                                                                                                                                                    |

## Ignore comments

`// biome-ignore lint/plugin: your reason` covers all our rules, so it needs no change when a rule is renamed. A comment that names one of our rules (`lint/plugin/biome-plugin-suitescript/<rule>`) needs the new name.

Change a comment only where one of Biome's own rules now makes the report:

| The comment was for                                                      | Put this in the comment                       |
| ------------------------------------------------------------------------ | --------------------------------------------- |
| A variable that hides a loaded `N/log` or `N/util` (`noGlobalShadowing`) | `lint/suspicious/noShadow`                    |
| An entry point with an empty body (`noEmptyEntryPoints`)                 | `lint/suspicious/noEmptyBlockStatements`      |
| An extra parameter the module does not use (`noExtraParams`)             | `lint/correctness/noUnusedFunctionParameters` |

**Comments with nothing left to ignore.** A `biome-ignore` comment on a line that 2.0 no longer reports gets the warning "Suppression comment has no effect", which fails a run with `--error-on-warnings`. Remove the comment. Look for it where:

- a rule reports less ([the list](#rules-that-report-less)), such as `noUnavailableServerGlobals` in code behind `if (typeof window !== "undefined")`;
- the rule is deleted ([the table](#old-and-new-names)), and no other rule of ours reports the line;
- the comment names `lint/nursery/noImpliedEval` or `lint/nursery/useIncludes`, which the configs no longer turn on. You can also [turn the rule on yourself](adopting-in-an-existing-project.md#biomes-nursery-rules).

**File-level comments.** `// biome-ignore-all lint/plugin: your reason` still covers all our rules in the file, and never gets that warning. It does not cover Biome's own rules, so for a report in the table above add a second `biome-ignore-all` that names the Biome rule.

## Rules that join `recommended`

These 11 were only in `all` in 1.x. Each one is a warning:

- [`noGetRangeAsInputData`](rules/noGetRangeAsInputData.md)
- [`noHardcodedAccountUrls`](rules/noHardcodedAccountUrls.md)
- [`noHardcodedInternalIds`](rules/noHardcodedInternalIds.md)
- [`noLookupInLoop`](rules/noLookupInLoop.md)
- [`noModuleExtensions`](rules/noModuleExtensions.md)
- [`noModuleScopeInit`](rules/noModuleScopeInit.md)
- [`noPositionalCreateColumn`](rules/noPositionalCreateColumn.md)
- [`noRecordLoadForFieldUpdate`](rules/noRecordLoadForFieldUpdate.md)
- [`noRecordLoadForLookup`](rules/noRecordLoadForLookup.md)
- [`requireLogTitle`](rules/requireLogTitle.md)
- [`requireUserEventTypeEnum`](rules/requireUserEventTypeEnum.md)

[`preferLibraryApiVersion`](rules/preferLibraryApiVersion.md), which was opt-in as `requireApiVersion21`, joins `strict` as a warning.

## Biome's own rules in the configs

| Rule                         | `configs/recommended`                                                                       | `configs/strict`                  |
| ---------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------- |
| `noEmptyBlockStatements`     | Now a warning                                                                               | Now a warning                     |
| `noSecrets`                  | Now on, [at Biome's defaults](adopting-in-an-existing-project.md#biomes-nosecrets) (`info`) | The same                          |
| `noShadow`                   | Now a warning                                                                               | Now a warning                     |
| `noUnusedFunctionParameters` | Now a warning (1.x turned it off)                                                           | Now a warning (1.x turned it off) |
| `noImpliedEval`              | No longer on                                                                                | No longer on                      |
| `useIncludes`                | Was not on                                                                                  | No longer on                      |

When `noUnusedFunctionParameters` reports a `define()` callback parameter, the module is not used: delete the parameter and its dependency together. An underscore before the name stops the report, but the script still loads the module, so keep that for a module you load only for its side effects.

## Rules that report more

- `noMissingModules` warns once per file that uses `log` or `util` without loading `N/log` or `N/util`. In 1.x only `all` did, through the two rules it replaces.
- `noUnavailableServerGlobals` reports `console` and many more browser and Node globals (error).
- `noUnknownModuleMember` reports a misspelled name in `import { ... } from "N/record"` (error).
- `noDynamicModulePath` reports a path worked out at run time that is passed to the `require` `define` gives you, whatever you named it (error).
- `requireClientValidateReturn` reports a `saveRecord` or `validate...` function that returns a value on some paths only (error). It also follows a validator returned under another name, as in `return { saveRecord: checkSave }`, or set on `exports`.
- `noToSource` reports `toSource()` in client scripts too (error).
- `noExtraParams` reports a destructured extra parameter the module uses, such as `load` in `define(["N/record"], (record, { load }) => load)` (error).
- `noHardcodedAccountUrls` names the access hash (`h=`) in a `media.nl` or `scriptlet.nl` URL and the anti-tampering value (`ns-at=`) in a `scriptlet.nl` URL, and reports the string that holds one when the URL is built from parts (warning).
- `noStackInResponse` reports a caught error that a RESTlet returns as text: `String(e)`, `e.toString()`, a template with `${e}` or `"..." + e`. It also reports `e.toString()` written to a response (warning). These string forms are not reported when they are only tested (`String(e).includes("x")`), used as a key or logged.
- `noModuleExtensions` also reads `require()`, `noLookupInLoop` also reports `search.lookupFields` and modules loaded under another name (`import * as s from "N/search"`), and `requireLogTitle` also reports an empty title.
- Rules that check calls to a module now know the default name in `import record, { Type } from "N/record"`. On such a file, `noUnknownModuleMember`, `noLookupInLoop`, `noHardcodedInternalIds`, `preferLogDetails` and `preferMatchingModuleNames` can report more.
- In TypeScript, a `this` parameter (`function (this: any, record: any)`) no longer counts as the first parameter. Rules that match parameters to modules or to the entry point's context can report more there, such as `requireOptions`, `noExtraDeps` and `requireUserEventTypeEnum`. The false reports it caused, such as those of `noExtraParams` and `noEntryPointPositionalParams`, are gone.

## Rules that report less

Most of these are false reports or second reports that are gone:

- `noMissingModules` covers only `N/crypto`, `N/log` and `N/util`. Biome's `noUndeclaredVariables` reports any other name nothing declares.
- `noSuiteScript1Api` leaves bare `nlapi...` and `nlobj...` names to `noUndeclaredVariables`, and untagged 1.0 files to `noUntaggedSuiteScript1`. So an untagged 1.0 file gets one warning from us, and still an error from `noUndeclaredVariables` for each use of a bare 1.0 name.
- `noCommentOnlyEntryPoints` leaves an entry point with nothing in it to Biome's `noEmptyBlockStatements`, and one without a return value to `requireClientValidateReturn`.
- `noUnavailableServerGlobals` skips code a server never reaches because it first checks for a global the server lacks. Behind `if (typeof window !== "undefined")`, for example, it reports no name at all, not only `window`. It also leaves `alert` to Biome's `noAlert`.
- `noExtraParams` reports only an extra parameter the module uses. Biome's `noUnusedFunctionParameters` reports the unused ones.
- `noExtraDeps` reports only `N/` modules, because a project file may be loaded for what it does when it loads. It accepts a rest parameter (`(...modules) =>`), which receives every module left.
- `noDynamicModulePath` accepts a `const` that holds a fixed path, or a list of them, a template with nothing inserted, and a call to your own function named `require`.
- `noDynamicSuiteQL` accepts a long query joined from fixed strings.
- `noLookupInLoop` leaves a lookup that runs once, such as the list in `for (const row of query.runSuiteQL(...).asMappedResults())`, and a variable named `record`, `search` or `query` that doesn't hold the module.
- `requireClientValidateReturn` leaves a validator that always throws.
- `preferLibraryApiVersion` reports only a library with no `@NApiVersion`. `requireApiVersion`, `requireValidApiVersion` and `noOldApiVersion` cover the rest.
- `noUnsanitizedHtml` accepts HTML joined from variables that only ever hold fixed text.
- `noModuleScopeInit` accepts `search.createColumn()` and `error.create()`, `noHardcodedSecrets` accepts `custsecret_` script IDs, and `preferMatchingModuleNames` accepts a leading underscore.
- `noRecordLoadForLookup` leaves a load that reads `subtotal` or `taxamountoverride`, which `search.lookupFields()` refuses.

## A fix that needs `--unsafe`

`biome check --write` no longer applies `noModuleExtensions`' fix. A `require("./helper.js")` with a single name works only if the module was loaded under that same name, so removing `.js` in one file can break another. Run `biome lint --write --unsafe --only=plugin` on the whole project to remove it everywhere (`--only=plugin` leaves out the unsafe fixes of Biome's own rules), and review the change: a name built from a variable is not changed.

**If you list rules one by one** instead of using `configs/recommended` or `configs/strict`, turn on the rules named above that take over a check: `noUndeclaredVariables`, `noEmptyBlockStatements`, `noAlert`, `noShadow` and `noUnusedFunctionParameters` under `linter.rules`, and `noUntaggedSuiteScript1` under `plugins`.

## Checks nothing replaces

- A variable named `log` or `util` in a file that didn't load the module.
- A 1.0 name that your project declares itself, such as `declare function nlapiLoadRecord` in TypeScript.
- `new Function("...")`, and a string passed to `setTimeout` in a client script. `noImpliedEval` caught both. It is in Biome's nursery group, so [turn it on yourself](adopting-in-an-existing-project.md#biomes-nursery-rules) if you want it.
