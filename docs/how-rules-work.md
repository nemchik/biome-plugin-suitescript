# How the rules work

What the rules look at to decide what a file is and what to report. For each rule, see the [list of rules](rules/README.md). For which rules exist and why, see [rule-priority.md](rule-priority.md).

## Script types

Many rules depend on the script type. It is the declared `@NScriptType` when that value is valid. Otherwise it is inferred from what the module returns: `beforeLoad` means a User Event, `onRequest` a Suitelet.

- A module that returns no distinctive entry point is a library, and rules about scripts leave it alone. Generic names such as `get`, `post`, `map` and `run` never make a module a script on their own.
- `noInvalidEntryPoints` reports mixed entry points (`pageInit` with `execute`) and missing required ones (a Map/Reduce needs `getInputData` and `map` or `reduce`). A `define` script whose inline factory returns none of its declared type's entry points is `requireEntryPoint`'s, but only for client scripts and the server script types in `VERIFIED_TYPES` (`src/lib/entry-point-findings.ts`, which cites the results pages: a refusal verified for one server script type counts for the others, [ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md)). For `EventSubscriber`, `CustomRecordActionScript`, `SpaServerScript` and the plug-in types with documented entry points, `noInvalidEntryPoints` reports it instead.
- `noWrongScriptTypeModules` follows Oracle's "Supported Script Types" table, except for `N/ui/message`. The table lists it as client-only, but Suitelets and user event `beforeLoad` scripts load it to build the message that `Form.addPageInitMessage` shows, as Oracle's own FAQ sample does.

## Tags

These rules check the `@NApiVersion` and `@NScriptType` tags ([ADR 0014](adr/0014-tag-checks-are-rules-and-the-cli-is-retired.md)). They follow the `api-version` and `script-type` rules of the [acdvs](https://github.com/acdvs/eslint-plugin-suitescript) and [btonasse](https://github.com/btonasse/eslint-plugin-suitescript) ESLint plugins.

| Rule                      | Reports                                                                                                                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `requireValidApiVersion`  | An empty or invalid `@NApiVersion` in any file, or a missing one in a server script with `@NScriptType`                                                                                                                                    |
| `requireApiVersion`       | A missing `@NApiVersion` in a client script, in a file whose `@NScriptType` is empty or invalid, or in a script whose entry points imply a type; a second `@NApiVersion` in one JSDoc block                                                |
| `noOldApiVersion`         | An `@NApiVersion` of 1.0, 2.0 or 2.x. That code still runs, so it is a `warn`, and it points to Oracle's [upgrade skill](https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/agent-skills/netsuite-suitescript-upgrade) |
| `noUnsupportedScriptType` | In a 2.1 file, an empty `@NScriptType` or a value NetSuite refuses on upload and at script record creation                                                                                                                                 |
| `requireScriptType`       | Any other empty or invalid `@NScriptType`, a second one in one JSDoc block, or a missing one when the entry points imply a type                                                                                                            |

A library needs no tags. These rules still read a library's `@NApiVersion` when it has one: `requireValidApiVersion`, `requireApiVersion` (only for a second tag), `noOldApiVersion`, `noModernSyntaxInSuiteScript20` and `noSuiteScript21OnlyModule`. `preferLibraryApiVersion` (in `strict`) asks for one.

The plugin does not read `deploy.xml` to find your scripts. Point Biome at your script sources with `includes`, never at build output ([ADR 0017](adr/0017-lint-script-sources-never-build-output.md)).

## `define`, `require` and `import`

Most rules read both AMD `define()` and ES `import`/`export`, in `.js` and `.ts`. The exceptions:

- **Only `define()` and `require()` calls:** `noAmdName`, `noAmdNameInScript`, `noDynamicModulePath`, `noExtraDeps`, `noExtraParams`, `noInvalidDefine`, `noMultipleDefine`, `noNestedDefineInScript`, `noModuleScopeInit`, `requireDefine` and `requireDefineInScript`. An ES module has no such call: its build writes the `define`. `noModuleExtensions` reads an `import` or `export ... from` only when it names a built-in module: the extension of any other module is the build's to read.
- **Not in TypeScript, nor in a `.js` file with a top-level `import` or `export`:** `noSuiteScript20SyntaxError` and `noModernSyntaxInSuiteScript20`, because NetSuite parses the compiled file. A file with both a `define()` and an `import` or `export` is skipped too.

An ES module with no `define` that is SuiteScript (it has an `@NApiVersion` or `@NScriptType` tag, or names an `N/` module) is read as the `define` its build makes:

- `noRefusedModuleScopeCalls` and `noModuleScopeApiCalls` read its top-level statements as the `define` callback.
- `noUnknownModuleDependency` and `noSuiteScript21OnlyDependency` read the imports and re-exports its build keeps as the dependencies. `noUnsupportedModuleInCustomTool` reads the imports only.
- `noInvalidEntryPoints` and `requireEntryPoint` read its runtime exports as the entry points.

## Type definitions

[`@hitc/netsuite-types`](https://github.com/headintheclouddev/typings-suitescript-2.1) has the type definitions for SuiteScript 2.1. In a TypeScript project that uses them, the compiler already rejects wrong option names, missing parameters and positional arguments to `N/` methods.

A plain JavaScript project gets nothing from them, so five rules are generated from them: `requireOptions`, `noUnknownOptions`, `noPositionalOptions`, `noInvalidEnumMember` and `noUnknownModuleMember`. They cover functions and enums of a module you loaded: they find what `record` is in `record.load(...)` from the `define()` or `import`. `noDeprecatedMember` reads the same generated data, for the members and options that the type definitions mark as deprecated.

Methods of an object, such as `rec.setValue` or `form.addField`, need the object's type. Only hand-written rules look at those. Some follow the object to where the file gets it, such as `query.create()` or an entry point's `context.form`. Others go by the method's name, in SuiteScript code only, and leave out your own modules and objects ([ADR 0005](adr/0005-guessing-rules-are-in-no-preset.md)).

The type definitions can lag a NetSuite release, so `noUnknownModuleMember` can report a member Oracle added recently.

## How the configs load the rules

`configs/minimal`, `configs/recommended` and `configs/strict` each load all their rules from one file, because Biome takes time to start every plugin file, and the rules share what they work out about your file ([ADR 0020](adr/0020-each-config-loads-one-bundled-file.md), [ADR 0021](adr/0021-rules-read-shared-facts-about-the-file.md)). A rule or a preset you list under `plugins` loads a file per rule, and each works that out itself. The findings are the same. What differs:

- `biome inspect plugins` and `biome lint --profile-rules` show a config's rules as one plugin. To see or time each rule, list the preset instead, such as `biome-plugin-suitescript/presets/recommended`.
- If a rule fails on a file with an error, a config reports that once for the file. `Rule biome-plugin-suitescript errored` means that a rule failed in a way that stopped the walk most rules share. Each of those then walks the file itself, and the one that failed is named too: it reports nothing after the place where it failed.
- Biome doesn't know that a config and a preset or rule you list hold the same rule, so that rule reports twice.

## Native Biome rules

Where Biome has a rule that does the job, the configs turn it on and this plugin has none of its own ([ADR 0018](adr/0018-native-biome-rules-come-first.md)). The [list of rules](rules/README.md#native-biome-rules) has each one. `configs/minimal` turns all of Biome's own rules off. No config turns on a rule from Biome's nursery group, because a Biome release that renames or moves one stops a config that names it. The adoption guide lists the [nursery rules](adopting-in-an-existing-project.md#biomes-nursery-rules) and the [other Biome rules](adopting-in-an-existing-project.md#biome-rules-our-configs-leave-off) you may want to add.

- **`noUndeclaredVariables`:** an assignment to an undeclared variable under `'use strict'` is ignored in 2.0 and throws in 2.1 (Oracle's [Strict Mode](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526433919.html) page, verified in [strict-mode](verification/results/strict-mode.md)).
- **`noUnusedFunctionParameters`:** an unused `define()` callback parameter is usually a dependency to remove. For a module loaded only for its side effects, start the parameter's name with an underscore.
- **`noShadow`:** it compares variables your code declares. A variable named `log` or `util` is reported where it hides a loaded `N/log` or `N/util`, not where it hides only the global.
- **`noAlert`:** it warns wherever it runs. `alert`, `confirm` and `prompt` exist in server scripts and do not throw, so `noUnavailableServerGlobals` does not report them.
- **`noSecrets`:** Oracle says "Don't hard-code any passwords in scripts." This rule reads a string's value, and the opt-in `noHardcodedSecrets` reads the name it is assigned to (`password`, `passwd`, `pwd`, `secret`, `apiKey`, `clientSecret`, `tokenSecret` or `consumerSecret`, exact match only). The configs turn it on and leave its severity and threshold at Biome's defaults (`info` and 41 on Biome 2.6.11). It reports the credential formats Biome knows (an AWS key id, a Slack token, a JWT, a password in a URL) and any other string that looks random. Some ordinary strings do too. How strict to be is your choice: the [adoption guide](adopting-in-an-existing-project.md#biomes-nosecrets) says how to accept a string, raise the severity or quiet the rule.
