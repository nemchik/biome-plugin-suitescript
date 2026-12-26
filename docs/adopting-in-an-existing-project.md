# Adopting the plugin in an existing SDF project

The [README](../README.md#use) turns every rule on at once, which suits a project that starts clean. An existing SDF project with hundreds of legacy files cannot fix everything in one pull request. This guide shows how to roll the plugin out one folder, file or feature at a time, and how to pair it with Biome's own rules for what the plugin does not cover. The package assumes SuiteScript 2.1 ([ADR 0004](adr/0004-assume-suitescript-2-1-only.md)): the rules that mention 1.0, 2.0 and 2.x exist to find that code so you can upgrade it.

Every config on this page was run on Biome 2.6.11 (the version this repo pins) in a scratch SDF project, unless it says otherwise. The paths assume the SuiteCloud project layout, where a JavaScript project keeps its sources in `src/FileCabinet/SuiteScripts/`; change them to yours. In a TypeScript project that folder holds the build output, so use a glob for your sources, such as `src/TypeScripts/**`, instead ([step 8](#8-lint-typescript-sources-not-the-compiled-amd)). The configs go in `biome.json`, which Biome reads as plain JSON: to keep comments in it, name it `biome.jsonc`.

## 0. Start with `configs/minimal`

Oracle's [Transitioning To SuiteScript 2.1](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_7161922360.html) (read 2026-12-20) says support for SuiteScript 1.0, SuiteScript 2.0 and scripts annotated `@NApiVersion 2.0` or `2.x` "is expected to be removed in NetSuite 2028.2", in phases:

- **2026.2:** "SuiteScript 2.1 becomes the standard scripting model for new and existing scripts."
- **2027.1:** "SuiteScript 1.0 enters end-of-life support, covering critical issues only. Other problems will require you to convert scripts to SuiteScript 2.1 first."
- **2028.1:** "SuiteScript 1.0 scripts can no longer be deployed in new accounts but remain deployable in existing accounts. SuiteScript 2.0/2.x scripts run as SuiteScript 2.1 by default."
- **2028.2:** "All new and existing scripts must use SuiteScript 2.1."

The same page adds: "If a feature or product area still requires an older SuiteScript version, follow the version requirements documented for that feature until related help content is updated."

`minimal` lets you lint a legacy project before any of it is upgraded: it stops a new or changed file NetSuite would refuse and leaves working 1.0, 2.0 and 2.x scripts alone. `recommended` then lists every file still to move (`noOldApiVersion`, `noUntaggedSuiteScript1`) and the 2.0/2.1 differences a retag can expose ([step 4](#4-upgrade-20-and-2x-scripts-to-21)).

`minimal` reports only files NetSuite cannot run: it refuses the upload or deploy, refuses to create a script record, or the file throws while it loads ([ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md)). Each of its rules rests on a sandbox verification, with the limits [ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md) records. Where one refusal comes from a mechanism that does not depend on the member, a rule reports the cases not tried too: every governed call while `define` runs, every refused syntax kind and 2.1-only module in a 2.x file, and `N/llm` or `N/sftp` imported in a custom tool written as an ES module. Three reports can name a file that runs. `noRefusedModuleScopeCalls` reports `cache.getCache()` and `runtime.getCurrentScript().getParameter()` at module scope, which worked in a 2.1 Suitelet's file uploaded over that of its existing script record ([module-scope-parameter-and-cache](verification/results/module-scope-parameter-and-cache.md)): the first deploy that creates the record fails, so move the call into an entry point. `noRefusedModuleScopeCalls` also reports a library although a script that loads it lazily, with `require` inside an entry point, runs it: suppress that report with `// biome-ignore lint/plugin: loaded lazily`. `noUnknownModuleDependency` assumes its list of modules (the type definitions plus Oracle's module list) is complete: if it reports a real `N/` module that NetSuite loads, open an issue so the module is added. `configs/minimal` turns Biome's own rules off too (`noDoubleEquals` alone would report most legacy code), so a project whose scripts work gets close to no findings. It can turn `minimal` on in CI on day one and stop a new or changed file that NetSuite would refuse. In a TypeScript project, put a glob for your sources (such as `src/TypeScripts/**`) in `includes`, not the File Cabinet path:

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/minimal"],
    "linter": {
        "includes": ["src/FileCabinet/SuiteScripts/**"]
    }
}
```

On 2026-12-21 `minimal` reported nothing on the sources of a working SDF project (290 files: 242 `.js`, 48 `.ts`), and a mutation check showed its rules ran: a misnamed TypeScript export and a `record.create` in a Suitelet's `define` callback were both reported. `minimal` reads TypeScript and other ES-module sources too, as the `define` their build makes: top-level statements as the `define` callback, imports as its dependencies and runtime exports as the entry points ([step 8](#8-lint-typescript-sources-not-the-compiled-amd)). Lint those sources, never the compiled output ([ADR 0017](adr/0017-lint-script-sources-never-build-output.md)).

A finding from `minimal` on a file you already deploy usually means a dead file, or one whose script record was created before the mistake. Then move to `recommended` with the steps below.

One finding can come from a script that still works. `noUnsupportedScriptType` reports a 2.1 file tagged `EmailCapturePlugin`, `BankStatementParserPlugin`, `PlatformExtensionPlugin` or `BankConnectivityPlugin`: NetSuite refuses these plug-in types for 2.1 (the first three at upload and at SDF deploy; `BankConnectivityPlugin`, which has no SDF object, at upload with the only feature Oracle says it needs turned on), Oracle lists Email Capture as SuiteScript 1.0 only, and Oracle's only Bank Connectivity sample is SuiteScript 2.0, so a plug-in of one of them that runs today runs on an older version on its way out. Adopting `minimal` means updating, replacing or retiring it. Plug-in types that need an account feature (`PromotionsPlugin`, `ShippingPartnersPlugin`, `ConsolidatedRateAdjustorPlugin`, `AdvancedRevRecPlugin` and the like) are not reported: any script type an Oracle source or a verification shows to exist is allowed ([ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md), amendment 2026-12-20).

## 1. Decide what Biome lints

Lint your **script sources**: the files you deploy to the File Cabinet, or the TypeScript they are compiled from. Never lint build output: it loses what the rules look for and misleads Biome's own rules, and a problem belongs where you edit, before the build ([ADR 0017](adr/0017-lint-script-sources-never-build-output.md)). Do not lint build scripts or tests with this plugin either: its rules assume NetSuite's runtime, so a build script that uses `document` is reported for no reason. Leave out unit tests that import Oracle's test stubs, such as `N/runtime/script` or `N/currentRecord/instance`, too: NetSuite has no such modules, so every config, `minimal` included, reports them as errors.

**Only script sources.** If Biome lints nothing else in the repo, limit the linter with `linter.includes` and keep the config the README recommends (in a TypeScript project, your sources' glob in place of the File Cabinet path, as in [step 0](#0-start-with-configsminimal)):

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "linter": {
        "includes": ["src/FileCabinet/SuiteScripts/**"]
    }
}
```

`linter.includes` limits every lint rule, Biome's own included. Files outside it are still formatted.

**Script sources plus other code.** If Biome should also lint your build scripts and tests with its own rules, scope the plugin instead. A config you extend cannot be scoped, so put the preset in an `overrides` entry and set there what `configs/recommended` would have set (the SuiteScript globals and the native rules it enables):

```jsonc
{
    "overrides": [
        {
            "includes": ["src/FileCabinet/SuiteScripts/**"],
            "javascript": { "globals": ["define", "require", "log", "util"] },
            "linter": {
                "rules": {
                    "correctness": {
                        "noUndeclaredVariables": "error",
                        "noUnusedFunctionParameters": "warn"
                    },
                    "security": {
                        "noGlobalEval": "error",
                        "noSecrets": "on"
                    },
                    "suspicious": {
                        "noAlert": "warn",
                        "noEmptyBlockStatements": "warn",
                        "noShadow": "warn"
                    }
                }
            },
            "plugins": ["biome-plugin-suitescript/presets/recommended"]
        }
    ]
}
```

The native rules above are the ones `configs/recommended` sets today; compare with `node_modules/biome-plugin-suitescript/configs/recommended.json` after an upgrade. A preset listed this way loads each rule from its own file, so Biome starts up to a few seconds slower than with `configs/recommended` ([why](how-rules-work.md#how-the-configs-load-the-rules)). If Biome lints only script sources, use `linter.includes` as above instead. A plugin entry can also carry its own `includes`, which works for a preset as well as a single rule:

```jsonc
{
    "plugins": [
        {
            "path": "biome-plugin-suitescript/presets/recommended",
            "includes": ["src/FileCabinet/SuiteScripts/**"]
        }
    ]
}
```

The `@NApiVersion` and `@NScriptType` rules (`requireApiVersion`, `requireValidApiVersion`, `noOldApiVersion`, `requireScriptType`, `noUnsupportedScriptType`) are plugin rules like the rest, so the same `includes` scope them. A file with no tags and no entry points is a library module and is not reported by them.

**`.js` files that use `import`.** Biome reads `"type"` in the nearest `package.json`. With `"type": "commonjs"` (what `npm init -y` writes), Biome parses `.js` files as scripts, and a file that uses `import` fails with "Illegal use of an import declaration outside of a module". AMD `define()` files parse either way. Remove the field, or set it to `"module"`, if your `.js` sources use `import`. Such a source is read as an ES module, like a TypeScript one ([step 8](#8-lint-typescript-sources-not-the-compiled-amd)).

## 2. Roll out one file or folder at a time

There are two ways to keep unreviewed code quiet while new and reviewed code is checked. Both work with the configs above.

**Exclude unreviewed folders.** Add a negated glob for each folder nobody has reviewed yet, and delete it when the folder is done:

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "linter": {
        "includes": [
            "src/FileCabinet/SuiteScripts/**",
            "!src/FileCabinet/SuiteScripts/legacy/**"
        ]
    }
}
```

**Suppress whole files.** Put a `biome-ignore-all` comment at the top of each unreviewed file, and remove it when the file is reviewed. It can go before or after the JSDoc tag block:

```js
// biome-ignore-all lint/plugin: not yet reviewed for biome-plugin-suitescript
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record"], (record) => {
    // ...
});
```

- `lint/plugin` suppresses every plugin rule in the file and leaves Biome's own rules on. Add `// biome-ignore-all lint: ...` instead to suppress everything.
- To suppress one plugin rule, give its full name: `lint/plugin/biome-plugin-suitescript/noSuiteScript1Api`. The short `lint/plugin/noSuiteScript1Api` does not suppress anything.
- Biome does not report a `lint/plugin` suppression that no longer suppresses anything, so a stale one stays until you remove it. Search for `biome-ignore-all lint/plugin` to see what is left to review.

Excluding folders suits a project whose folders match its review plan; suppressing files suits one where reviewed and unreviewed files sit side by side. The comment travels with the file, so it also survives a move.

## 3. Roll out one feature at a time

To turn rules on in batches instead of all at once, skip the presets and list rules by hand. Extend `configs/suitescript2`, which declares the SuiteScript globals and nothing else, and add rules as each batch is fixed:

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/suitescript2"],
    "plugins": [
        "biome-plugin-suitescript/noSuiteScript1Api",
        "biome-plugin-suitescript/noUntaggedSuiteScript1",
        "biome-plugin-suitescript/noOldApiVersion",
        "biome-plugin-suitescript/requireApiVersion",
        "biome-plugin-suitescript/requireValidApiVersion",
        "biome-plugin-suitescript/requireScriptType",
        "biome-plugin-suitescript/noUnsupportedScriptType"
    ],
    "linter": {
        "includes": ["src/FileCabinet/SuiteScripts/**"],
        "rules": {
            "correctness": { "noUndeclaredVariables": "error" }
        }
    }
}
```

That first batch is an inventory of the old code:

- Biome's `noUndeclaredVariables` reports `nlapi*` and `nlobj*` names, and any other name nothing declares (`error`). No plugin rule reports a bare 1.0 name in a file with a tag, a `define`, a `require` or an `import`, so keep it on.
- `noSuiteScript1Api` reports methods that only exist on 1.0 objects, and `window.nlapi*` (`error`). It reports nothing in a file `noUntaggedSuiteScript1` reports.
- `noUntaggedSuiteScript1` reports a file with no tag, no `define`, `require` or `import`, and 1.0 calls: an untagged 1.0 script (`warn`).
- `noOldApiVersion` reports `@NApiVersion` 1.0, 2.0 or 2.x and points to Oracle's [upgrade skill](https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/agent-skills/netsuite-suitescript-upgrade) (`warn`).
- `requireApiVersion`, `requireValidApiVersion`, `requireScriptType` and `noUnsupportedScriptType` report a script whose tags are missing or invalid, and any file whose `@NApiVersion` value is empty or invalid (`error`).

When the batches cover most of a preset, switch to `configs/recommended` (or `configs/strict`) and drop the hand-written list. A rule's severity is fixed: Biome does not let you change it or drop one rule from a preset ([Choosing what to enforce](../README.md#choosing-what-to-enforce)).

## 4. Upgrade 2.0 and 2.x scripts to 2.1

Oracle says to move every 1.0, 2.0 and 2.x script to 2.1 "by the 2028.2 release" ([Enabling SuiteScript 2.1 at the Account Level](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157960966997.html)). Plan to finish before 2028.1, so a release is left for what you find.

The rules in `recommended` report the 2.0/2.1 differences a retag can expose: `noToSource`, `noErrorStringify`, `noRestletStringReturn`, `noModernSyntaxInSuiteScript20`, `noSuiteScript21OnlyModule` and others (the [2.0 vs 2.1 research page](research/suitescript-2-0-vs-2-1.md) lists them). Some differences are not visible in the source, so also run the scripts on the 2.1 engine before you retag them:

1. In a **sandbox**, go to Setup > Company > Preferences > General Preferences and set "Execute SuiteScript 2.x Server Scripts as" to 2.1, and check "Execute SuiteScript 2.0 Server Scripts as 2.1". 2.0- and 2.x-tagged server scripts then run on the 2.1 engine without a change to the file.
2. Run your server scripts and read their execution logs. Oracle calls a script validated when it runs with the preference on, does what it should, and logs no 2.1 compatibility errors.
3. Retag each validated file `@NApiVersion 2.1`. Turn the preference off again at any time to go back.

What this repo verified, and what it did not:

- With "Execute SuiteScript 2.0 Server Scripts as 2.1" checked, a 2.0 server script and the modules it loads ran exactly like 2.1 ([engine-20-to-21-switch](verification/results/engine-20-to-21-switch.md)). With "Execute SuiteScript 2.x Server Scripts as" set to 2.1, a 2.x Suitelet ran on the 2.1 engine, and a `record.Type` read in its `define` callback still worked, though NetSuite refuses a 2.1 script for one ([unrunnable-entry-scripts](verification/results/unrunnable-entry-scripts.md), eighth and fifth rounds; `noRefusedModuleScopeCalls` reports it once the file is tagged 2.1).
- A file tagged 2.0 or 2.x is still parsed as 2.0 when NetSuite creates its script record. With 2.1-only syntax in it, the file uploads, but NetSuite cannot create a script record from it (Create Script Record and SDF deploy both fail), and, with both preferences off, a server script record already on it fails at run time with a syntax error until you retag it ([es2015-syntax-in-2-0-entry](verification/results/es2015-syntax-in-2-0-entry.md); `noSuiteScript20SyntaxError` reports it). `const` alone is accepted under 2.0, but it is function-scoped and a reassignment is silently ignored. That was checked with both preferences off. Oracle's page says that "when the preferences are set to 2.1, scripts annotated with @NApiVersion 2.x or 2.0 still use SuiteScript 2.0 syntax rules when uploaded"; the file itself uploads, and it is record creation that was still refused with each preference changed: an arrow function with "Execute SuiteScript 2.0 Server Scripts as 2.1" checked, and an arrow function and `let` in a 2.x file with "Execute SuiteScript 2.x Server Scripts as" set to 2.1 ([unrunnable-entry-scripts](verification/results/unrunnable-entry-scripts.md)).
- "Client scripts are not affected by the server-script preference" ([Troubleshooting SuiteScript 2.1 Migration Issues](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_0827015351.html)): they run in the user's browser ([ecmascript-level](verification/results/ecmascript-level.md)). Their script record is still refused for 2.1-only syntax under a 2.0 or 2.x tag: a 2.0 and a 2.x client script with an arrow function were refused ([unrunnable-entry-scripts](verification/results/unrunnable-entry-scripts.md); `noSuiteScript20SyntaxError` reports it).
- A custom module runs on the engine of the script that loads it, whatever its own tag says ([engine-untagged](verification/results/engine-untagged.md), [engine-tagged-2-0](verification/results/engine-tagged-2-0.md)). `preferLibraryApiVersion` (in `strict`) reports a library with no `@NApiVersion` tag, if you want the tag there too; `requireApiVersion` reports a script without one, and `noOldApiVersion` an old tag in any file.

## 5. Fit two of Biome's own rules to your folders

### `console` and `noConsole`

`console` works only in client scripts. `noUnavailableServerGlobals` reports it in a server script, but not in a library, because a client script may load that. Biome's `noConsole` reports `console` in every file, so turn it on and leave your client scripts out.

**Client scripts in their own folder:** turn it off there with `overrides`:

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "linter": {
        "rules": {
            "suspicious": { "noConsole": "error" }
        }
    },
    "overrides": [
        {
            "includes": ["src/FileCabinet/SuiteScripts/client/**"],
            "linter": {
                "rules": {
                    "suspicious": { "noConsole": "off" }
                }
            }
        }
    ]
}
```

**Client and server scripts in one folder:** leave out the `overrides`, and put a comment at the top of each client script:

```js
// biome-ignore-all lint/suspicious/noConsole: client script
```

For one line, put `// biome-ignore lint/suspicious/noConsole: your reason` above it. With `noConsole` on, `console` in a server script gets two reports, one from each rule.

### Bundled libraries and `noShadow`

Minified and bundled files reuse short variable names, so `noShadow` reports them often. The simplest answer is to leave out a library you didn't write. Do it before you turn on `recommended`. `files.includes` keeps Biome from linting and formatting it:

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "files": {
        "includes": ["**", "!src/FileCabinet/SuiteScripts/lib/vendor"]
    }
}
```

To keep the other rules on it, turn off only `noShadow` there:

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "overrides": [
        {
            "includes": ["src/FileCabinet/SuiteScripts/lib/vendor/**"],
            "linter": {
                "rules": {
                    "suspicious": { "noShadow": "off" }
                }
            }
        }
    ]
}
```

## 6. Block vendored libraries and path aliases with `noRestrictedImports`

Legacy projects often ship copies of libraries (moment, lodash, Papa Parse) and load modules through AMD config path aliases (`@NAmdConfig`). Biome's own `noRestrictedImports` can steer new code to `N/` modules and relative paths:

```jsonc
{
    "linter": {
        "rules": {
            "style": {
                "noRestrictedImports": {
                    "level": "error",
                    "options": {
                        "paths": {
                            "moment": "Use N/format or Date instead of moment.",
                            "lodash": "Use N/util or plain JavaScript instead of lodash.",
                            "papaparse": "Use an N/ module or plain JavaScript instead of Papa Parse."
                        },
                        "patterns": [
                            {
                                "group": ["*/**", "!N/**", "!./**", "!../**"],
                                "message": "Use a relative path, not an AMD config path alias or an absolute path."
                            }
                        ]
                    }
                }
            }
        }
    }
}
```

- `paths` names each library with the message to show. The keys are the module ids your code imports: use the alias name if the library is loaded through one.
- The pattern reports any id with a `/` that is not an `N/` module or a relative path, such as `lib/helpers` or `/SuiteScripts/lib/helpers`. An alias with no `/` (`helpers`) is not matched: add it to `paths`, or use the group `["**", "!N/**", "!./**", "!../**"]` to allow only `N/` modules and relative paths, which also reports every bare library name a second time with the pattern's message.

**It only sees `import` and `require("...")` calls.** On Biome 2.6.11 it reports ES `import` declarations (in `.js` and `.ts`) and a CommonJS `require("lodash")`, but not the dependency array of an AMD `define([...])`. In AMD sources it reports nothing, so it is a guard for new code written with `import`, or for TypeScript sources, not a way to find old AMD dependencies.

## 7. Add the opt-in rules where they fit

The rules marked `opt-in` in the [list of rules](rules/README.md) are in no preset, most because they guess ([ADR 0005](adr/0005-guessing-rules-are-in-no-preset.md)). Add them for a specific review rather than for every build:

- **Security reviews:** `noHardcodedSecrets`, `noInsecureCookie`, `noInsecureRandom`, `noLocationHeader`, `noRequestDrivenAccess`, `noPublicFileUpload`, `noPublicSavedSearch`, `noSensitiveBrowserStorage` and `noUnsafeCsp`.
- **SuiteQL hygiene:** `noSuiteQLSelectStar` and `noSuiteQLSystemNoteJoin`.

A review can run with extra rules without changing the main config. Put them in a second file next to `biome.json` that extends it, and run `npx biome lint --config-path=biome.review.jsonc .`:

```jsonc
// biome.review.jsonc
{
    "extends": ["./biome.json"],
    "plugins": [
        "biome-plugin-suitescript/noHardcodedSecrets",
        "biome-plugin-suitescript/noInsecureRandom",
        "biome-plugin-suitescript/noRequestDrivenAccess"
    ]
}
```

Keep it in the project root under a name other than `biome.json`: a `biome.json` in a subfolder is a second root config, and Biome refuses to run ("Found a nested root configuration").

### Biome's `noSecrets`

`configs/recommended` and `configs/strict` turn it on, because Oracle says not to hard-code credentials, and leave its severity and threshold at Biome's defaults (`info` and 41 on Biome 2.6.11). It reports credentials in a format Biome knows, such as an AWS key id, a Slack token, a JWT or a password in a URL, and any other string that looks random. An `info` finding is shown but never fails a run, not even with `--error-on-warnings`.

If you find a real credential, revoke it as well as removing it: it is still in your Git history.

**To accept a string,** add a comment that says what it is. Some ordinary strings look random to the rule. In SuiteScript these include long variable names in log messages, saved search ids such as `customsearch1023`, search formulas, NetSuite URLs and HTML fragments:

```js
// biome-ignore lint/security/noSecrets: a saved search id, not a credential
const OPEN_ORDERS = "customsearch1023";
```

**To let it fail your CI,** raise its severity in your own config: `error` always fails the run, `warn` only with `--error-on-warnings`.

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "linter": {
        "rules": {
            "security": { "noSecrets": "error" }
        }
    }
}
```

**To quiet it,** raise `entropyThreshold`. At 100 only the formats Biome knows are left, so a random token in any other format is no longer reported. `"on"` keeps Biome's default severity:

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "linter": {
        "rules": {
            "security": {
                "noSecrets": {
                    "level": "on",
                    "options": { "entropyThreshold": 100 }
                }
            }
        }
    }
}
```

**To check names too,** add our opt-in [`noHardcodedSecrets`](rules/noHardcodedSecrets.md). It reads the name a string is assigned to, such as `password` or `apiKey`, so it finds a password that doesn't look random. Its findings are errors:

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "plugins": ["biome-plugin-suitescript/noHardcodedSecrets"]
}
```

### Biome rules our configs leave off

Besides `noConsole` ([step 5](#console-and-noconsole)), two stable rules are worth a look:

- **`noRestrictedGlobals`** (`style`) reports the globals you list in `deniedGlobals`, for example `XMLHttpRequest` in client scripts that should use `N/https`. It also reports the globals `event` and `error`.
- **`noUnresolvedImports`** (`correctness`) reports an `import` of a file that doesn't exist, or of a name the file doesn't export. It doesn't read `define()`. It reports every `N/` import until `paths` in your `tsconfig.json` maps `N/*` to the type definitions. On Windows it also reported an absolute path such as `/SuiteScripts/lib/helper` that `paths` mapped. In TypeScript, `tsc` already checks this.

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "linter": {
        "rules": {
            "correctness": { "noUnresolvedImports": "error" },
            "style": {
                "noRestrictedGlobals": {
                    "level": "warn",
                    "options": {
                        "deniedGlobals": {
                            "XMLHttpRequest": "Use N/https instead."
                        }
                    }
                }
            }
        }
    }
}
```

### Biome's nursery rules

**These may change.** Biome's nursery group holds rules it is still working on. When a release renames one or moves it out of nursery, Biome can stop with an error on a config that names it. That is why no config of ours turns one on. If you add one, pin an exact Biome version and check these names when you update.

These were in nursery in Biome 2.6.11:

- **`noImpliedEval`:** no `new Function("...")`, and no string passed to `setTimeout` or `setInterval`. Our 1.x configs had it on.
- **`noMixedReturns`:** a function that returns a value on some paths returns one on every path.
- **`noJsRestrictedProperties`:** no use of the object members you list. It reports nothing until you list some.
- **`useIncludes`:** `list.includes(x)` instead of `list.indexOf(x) !== -1`, where Biome can tell that `list` is an array. The 1.x `configs/all` had it on.

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "linter": {
        "rules": {
            "nursery": {
                "noImpliedEval": "error",
                "noMixedReturns": "warn",
                "useIncludes": "warn",
                "noJsRestrictedProperties": {
                    "level": "warn",
                    "options": {
                        "entries": [
                            {
                                "object": "log",
                                "property": "debug",
                                "message": "Remove debug logging before you merge."
                            }
                        ]
                    }
                }
            }
        }
    }
}
```

## 8. Lint TypeScript sources, not the compiled AMD

If you write TypeScript and compile it to AMD for the File Cabinet, lint the `.ts` sources and never the compiled output, not even to cover what the rules below miss on the sources ([ADR 0017](adr/0017-lint-script-sources-never-build-output.md)). The compiler renames what the rules look for (`log` becomes `_log`, `record.create()` becomes `(0, _record.create)()`), Biome's own rules misfire on the output, and a finding there points at a line nobody edits. Most rules read both `define()` and `import`, so they work on the source, and the line numbers point at the code you wrote. Two kinds of rule do not: the rules that look [only at `define()` and `require()` calls](how-rules-work.md#define-require-and-import) report nothing in an `import`/`export` source, which has no `define` of its own, and `noModernSyntaxInSuiteScript20` and `noSuiteScript20SyntaxError` skip `.ts` files and ES-module `.js` files (NetSuite parses the compiled JavaScript, whose syntax the build target decides).

**What `minimal` checks in a TypeScript source.** An ES module with no `define()` that is SuiteScript (it has an `@NApiVersion` or `@NScriptType` tag, or names an `N/` module) is read as the `define` its build makes (swc and tsc put every top-level statement in the `define` callback; [#271](https://github.com/nemchik/biome-plugin-suitescript/issues/271)):

- `noRefusedModuleScopeCalls`: a call NetSuite refuses while the `define` callback runs, at the top level of the file, through a namespace or named import (`create()` from `N/record` compiles to `(0, _record.create)()`). A default import of an `N/` module is not read: what it holds depends on the build's interop setting. This is the risk TypeScript does not remove: the compiler moves the top-level code of every library you import into a `define` callback too.
- `requireEntryPoint`: a script that exports none of its type's entry points by name. A misnamed export (`handleRequest`) and `export default { onRequest }` are both refused at script record creation: NetSuite reads the compiled `exports` object and does not unwrap `default` ([compiled-entry-point-shapes](verification/results/compiled-entry-point-shapes.md)).
- `noUnknownModuleDependency` and `noSuiteScript21OnlyDependency`: a module the build keeps as a `define` dependency. In TypeScript that is a side-effect import, such as `import "N/types"`, or an `export * from "N/types"`; both pass `tsc`. An import with bindings, or a re-export by name, is left to the `recommended` rules, because a compiler drops it when the bindings are used only as types. `tsc` reports most other unknown modules (TS2307).
- `noUnsupportedModuleInCustomTool`: `N/llm` or `N/sftp` in a custom tool, in TypeScript only as a side-effect import (`import "N/sftp"`). An import with bindings is left to `noWrongScriptTypeModules` in `recommended`, for the same reason.
- `requireValidApiVersion` and `noUnsupportedScriptType`: the tags, as in JavaScript.

`noAmdNameInScript` and `requireDefineInScript` have nothing to read in an ES module (the build writes the `define`), and `noSuiteScript20SyntaxError` skips it, in `.ts` and `.js`.

**Guards on the TypeScript side.** A few compiler settings and habits cover what a lint rule cannot:

- `"noUnusedLocals": true` reports an entry point you wrote but forgot to `export`.
- `"erasableSyntaxOnly": true` rejects `enum` and `namespace`, which compile to code that runs at module scope.
- Keep the `@NApiVersion` and `@NScriptType` block first in the file, above every `import`. swc drops a tag block that sits after the imports, and the editor's "Add import" quick fix can put an import above it ([#271](https://github.com/nemchik/biome-plugin-suitescript/issues/271)); no rule reports that yet. tsc 5.9.3 dropped a tag block that sat directly above the first `import` ([compiled-entry-point-shapes](verification/results/compiled-entry-point-shapes.md)), so check that your compiled files keep it.

A config for the sources:

```jsonc
{
    "extends": ["biome-plugin-suitescript/configs/recommended"],
    "linter": {
        "includes": ["src/TypeScripts/**/*.ts", "!**/*.test.ts"]
    }
}
```

`import type` and `export type` from `N/types` are fine. The module exists only in the type definitions, so a runtime load of it is reported: a side-effect `import "N/types"` and an `export * from "N/types"` by `noUnknownModuleDependency` (`minimal`), and `export * as ns from` and `export { X } from` without `type` by `noUnknownModules`. A plain `import { X } from "N/types"` is left to Biome's `useImportType`, which turns it into `import type`.

**The build target.** A 2.1 server script ran every ECMAScript 2015 to 2025 feature this repo sampled, syntax and built-ins, and SDF validated and deployed ES2024 and ES2025 syntax written in a 2.1 file; ES2026's `Error.isError` and `Math.sumPrecise` are missing ([ecmascript-level](verification/results/ecmascript-level.md), [ecmascript-2025-sdf](verification/results/ecmascript-2025-sdf.md), NetSuite 2026.2). Oracle's page states ECMAScript 2023. So target ES2023, which Oracle promises, or up to ES2025, which this repo verified for server scripts; do not use an open-ended "latest" target, which can pass newer syntax through. A compiler does not add missing built-ins, so a target does not make ES2026 methods available. Client scripts run in the user's browser, so their level is the browser's.

**The compiler.** TypeScript 7 removed `"module": "amd"` (`tsc` 7.0.2: "Option 'module=AMD' has been removed"). To emit AMD, use a TypeScript version that still has it, or a compiler with an AMD output such as swc. Either way, lint the sources, and keep the output folder out of Biome's `includes`.
