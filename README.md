# biome-plugin-suitescript

[![npm version](https://img.shields.io/npm/v/biome-plugin-suitescript)](https://www.npmjs.com/package/biome-plugin-suitescript)
[![CI](https://img.shields.io/github/actions/workflow/status/nemchik/biome-plugin-suitescript/ci.yml?branch=main&label=CI)](https://github.com/nemchik/biome-plugin-suitescript/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/biome-plugin-suitescript)](https://github.com/nemchik/biome-plugin-suitescript/blob/main/LICENSE)

Biome lint rules for NetSuite SuiteScript. They catch code that NetSuite refuses, that breaks when it runs, or that wastes governance units, before you deploy it.

The rules come from Oracle's SuiteCloud agent skills, the SuiteScript type definitions and Oracle's documentation. Where those disagree, we test in a NetSuite sandbox and publish the result.

Use it on any SuiteScript 2.1 project, JavaScript or TypeScript. Still have 1.0 or 2.0 scripts? The same setup lists what's left to upgrade, and keeps the code healthy afterwards.

Oracle is retiring the older versions in steps:

- **2027.1:** SuiteScript 1.0 gets critical fixes only.
- **2028.1:** new accounts can't deploy 1.0 scripts, and 2.0 and 2.x scripts run as 2.1 by default.
- **2028.2:** every script must use 2.1.

For example, this Suitelet asks for a module that doesn't exist. It's `N/record`, not `N/records`:

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/records"], (record) => {
```

Biome reports it on your machine, with the line and the reason:

```text
src/suitelet.js:5:9 plugin

  x NetSuite has no module 'N/records', so it cannot load this file.

  > 5 | define(["N/records"], (record) => {
      |         ^^^^^^^^^^^
```

## Install

[Biome](https://biomejs.dev) is a linter and formatter for JavaScript and TypeScript. This package adds rules to it, so install both:

```sh
npm i -D @biomejs/biome biome-plugin-suitescript
```

You need Biome 2.6.10 or later, and Node.js 24, the version Oracle's SuiteCloud CLI needs.

## Use

Create a `biome.json` file in the root of your project:

```json
{
    "extends": ["biome-plugin-suitescript/configs/recommended"]
}
```

Then lint the project:

```sh
npx biome lint
```

`biome check` and `biome ci` run the same rules, and check formatting too. To see it run first, open the [example project](https://github.com/nemchik/biome-plugin-suitescript-example) in GitHub Codespaces.

There are three configs. Each one includes the rules of the one before it:

| Config                                         | What it reports                                                                                                                                      |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `biome-plugin-suitescript/configs/minimal`     | Only files NetSuite can't run. Biome's own rules are off, so an older project that works can use it from day one                                     |
| `biome-plugin-suitescript/configs/recommended` | Also code that breaks, that Oracle says not to write, or that wastes governance units. Biome's recommended rules are on                              |
| `biome-plugin-suitescript/configs/strict`      | Also our style preferences, and warnings about options and enum members the type definitions don't list, which can be wrong after a NetSuite release |

`strict` isn't every rule. The opt-in rules are in no config, and for Biome's own rules it uses Biome's recommended ones. To turn on all of Biome's rules too, set that in your own config:

```json
{
    "extends": ["biome-plugin-suitescript/configs/strict"],
    "linter": { "rules": { "preset": "all" } }
}
```

## Rules

The [full list of rules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/README.md) has every rule with its severity and preset, and a page for each. Some examples by topic:

- **Files NetSuite refuses:** `noUnknownModuleDependency`, `requireEntryPoint`, `noRefusedModuleScopeCalls`
- **Script types and tags:** `requireApiVersion`, `requireScriptType`, `noInvalidEntryPoints`, `noWrongScriptTypeModules`
- **Loading modules:** `noMissingModules`, `noExtraDeps`, `noDynamicModulePath`
- **Calling the API:** `requireOptions`, `noUnknownModuleMember`, `noMixedRecordMode`
- **Code that fails without an error:** `requireEachReturn`, `noOneBasedSublistLoop`, `noBlockedHttpsHeader`
- **Governance units:** `noLookupInLoop`, `noRecordLoadForLookup`, `noRecordLoadForFieldUpdate`
- **SuiteQL:** `noDynamicSuiteQL`, `noSuiteQLLimit`, `noSuiteQLOffset`, `noSuiteQLFetchAfterUnion`, `requireOrderByForPagedSuiteQL`
- **Security:** `noUnsanitizedHtml`, `noHardcodedAuthPasswords`, `noSensitiveLog`, `noWildcardCors`
- **Moving to 2.1:** `noOldApiVersion`, `noSuiteScript1Api`, `noErrorStringify`, `noToSource`
- **Style preferences:** `preferLogDetails`, `preferMatchingModuleNames`, `preferLibraryApiVersion`

An `error` means the code breaks. A `warn` means it works but should not be done.

## Choosing what to enforce

Biome doesn't let you change a plugin rule's severity or drop one rule from a preset. You can do these instead:

- **Lint only your script sources.** Set `linter.includes` to the folder you write scripts in, never to build output:

    ```json
    {
        "extends": ["biome-plugin-suitescript/configs/recommended"],
        "linter": { "includes": ["src/FileCabinet/SuiteScripts/**"] }
    }
    ```

- **Add a rule.** Opt-in rules can be wrong about your code, or depend on a choice only you can make, so you add them by name. Don't add a rule or preset your config already has: it can report twice. An entry can have its own `includes`:

    ```json
    {
        "extends": ["biome-plugin-suitescript/configs/recommended"],
        "plugins": [
            "biome-plugin-suitescript/noHardcodedSecrets",
            { "path": "biome-plugin-suitescript/noClientLog", "includes": ["src/**/client/**"] }
        ]
    }
    ```

- **Accept one finding.** Put `// biome-ignore lint/plugin: your reason` on the line above it. This silences every plugin rule on that line. To silence one rule only, name it: `// biome-ignore lint/plugin/biome-plugin-suitescript/noLookupInLoop: your reason`.
- **Pick every rule yourself.** Extend `configs/suitescript2`, which only declares the SuiteScript globals (`define`, `require`, `log` and `util`). Then list the plugin rules you want, and turn on Biome's own rules under `linter`:

    ```json
    {
        "extends": ["biome-plugin-suitescript/configs/suitescript2"],
        "plugins": [
            "biome-plugin-suitescript/noUnavailableServerGlobals",
            "biome-plugin-suitescript/noSuiteScript1Api"
        ],
        "linter": {
            "rules": {
                "correctness": { "noUndeclaredVariables": "error" }
            }
        }
    }
    ```

    You can also list a preset, such as `biome-plugin-suitescript/presets/recommended`. A preset has only our rules, not Biome's. It loads each rule from its own file, so Biome starts up to a few seconds slower than with `configs/recommended`, which loads one file for all of them.

## Upgrading

- **From version 1.x of this plugin:** 2.0 renames and removes rules, and the `all` preset is now `strict`. The [2.0 migration table](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/upgrading-to-2.0.md#old-and-new-names) lists every old name with its new one.
- **From SuiteScript 1.0 or 2.0:** start with `configs/minimal`, then move to `configs/recommended`, where `noOldApiVersion` and `noUntaggedSuiteScript1` list the files still to upgrade. The [adoption guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adopting-in-an-existing-project.md) goes one folder, file or feature at a time.
- **From the ESLint plugins:** the [ESLint migration guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/migrating-from-eslint.md) maps each of their rules to ours.
- **To a new version of this plugin:** a minor release can add a rule to a preset or raise a severity, so pin an exact version and read the [changelog](https://github.com/nemchik/biome-plugin-suitescript/blob/main/CHANGELOG.md) when you upgrade.

## More docs and credits

- [How the rules work](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/how-rules-work.md): script types, tags, ES modules, type definitions and Biome's own rules
- [Sandbox test results](https://github.com/nemchik/biome-plugin-suitescript/tree/main/docs/verification/results): what NetSuite did when we tested it
- [How rules are chosen](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rule-priority.md): sources, severity and presets
- [Contributing](https://github.com/nemchik/biome-plugin-suitescript/blob/main/CONTRIBUTING.md): reporting a bug, proposing a rule and development

The first rules, and the module and script type data, come from [acdvs/eslint-plugin-suitescript](https://github.com/acdvs/eslint-plugin-suitescript), [btonasse/eslint-plugin-suitescript](https://github.com/btonasse/eslint-plugin-suitescript) and [acdvs/eslint-plugin-amd](https://github.com/acdvs/eslint-plugin-amd). Four rules of [hannasdev/eslint-plugin-suitescript-compat](https://github.com/hannasdev/eslint-plugin-suitescript-compat) overlap rules here that were written independently. Each rule's page credits its sources.

MIT licensed, like the plugins it builds on.
