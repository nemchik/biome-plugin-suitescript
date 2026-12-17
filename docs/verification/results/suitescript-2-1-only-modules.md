# `N/pgp` and `N/crypto/random` in a SuiteScript 2.0 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** hand check, not a runner probe: `suitecloud project:deploy` of an SDF project with one Suitelet script object per file (status Testing). The file upload and `project:validate` pass; the error comes when NetSuite creates the script record
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

A 2.0 Suitelet that loads `N/pgp`:

```js
/**
 * D-14 (#223): is N/pgp 2.1-only? A 2.0-tagged Suitelet that lists N/pgp in
 * its define. A rejected upload or a failing load is the answer. ECMAScript 5
 * on purpose: a 2.0-tagged file is validated with 2.0 syntax rules (D-15).
 *
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define(["N/pgp"], function (pgp) {
    function t(out, key, read) {
        try {
            out[key] = read();
        } catch (e) {
            out[key] = "THROWS: " + e.name + ": " + e.message;
        }
    }
    return {
        onRequest: function (context) {
            var out = {};
            var toSource = typeof Object.prototype.toSource;
            var promise = typeof Promise;
            var guess = "unknown";
            if (toSource === "function") guess = "2.0";
            else if (promise === "function") guess = "2.1";
            out.engine = {
                graal: typeof Graal,
                guess: guess,
                promise: promise,
                toSource: toSource,
            };
            t(out, "typeof pgp", function () {
                return typeof pgp;
            });
            t(out, "pgp members", function () {
                return Object.keys(pgp).sort();
            });
            context.response.write(JSON.stringify(out));
        },
    };
});
```

A 2.0 Suitelet that loads `N/crypto/random`:

```js
/**
 * D-14: is N/crypto/random 2.1-only in server scripts? A 2.0-tagged Suitelet
 * listing it. ECMAScript 5 so only the module can fail.
 *
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define(["N/crypto/random"], function (random) {
    return {
        onRequest: function (context) {
            context.response.write("typeof random: " + typeof random);
        },
    };
});
```

Controls in the same deploys: the same kind of Suitelet tagged 2.0 with no module, and one tagged 2.1, were both created.

## Results

Both deploys failed at `CUSTOM_OBJECT_CREATION` for the script object, with the same error (Java object hashes removed):

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"{stack=[Ljava.lang.Object;@<hash>, toJSON=org.mozilla.javascript.InterpretedFunction@<hash>, name=MODULE_DOES_NOT_EXIST, toString=org.mozilla.javascript.InterpretedFunction@<hash>, id=, message=Module does not exist: /SS_SCRIPT_FOR_METADATA.js, TYPE=error.SuiteScriptModuleLoaderError}","message":"","stack":[]}
```

Every 2.0 script object also got the warning "The project contains SuiteScript 2.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible."

## Explanation

NetSuite evaluates a script when it creates the script record, with the engine of the file's tag: the `org.mozilla.javascript` classes in the error are Rhino, the 2.0 engine. Under 2.0 neither `N/pgp` nor `N/crypto/random` loads (`MODULE_DOES_NOT_EXIST`), so a 2.0 server script that lists either one cannot become a script record. This matches Oracle's [SuiteScript 2.1 Modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html) table, which marks `N/pgp` "SuiteScript 2.1 only" and `N/crypto/random` "server scripts support SuiteScript 2.1 only" (D-14 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)). `N/crypto/random` was not tried in a 2.0 client script; the other four modules are in the update below.

## Decision

`noSuiteScript21OnlyModule` stays `error` in `recommended`. Its comment now cites this page for `N/pgp` and `N/crypto/random` in server scripts; the other modules rested on Oracle's table alone until the update below.

## Update (2026-12-17): `N/dataStore`, `N/documentCapture`, `N/llm` and `N/machineTranslation`

The same method, NetSuite 2026.2, the same sandbox, with a 2.1 control per module: a module can also be missing because a feature is off in the account, which would make a 2.0 failure say nothing. The account preference "Execute SuiteScript 2.0 Server Scripts as 2.1" was unchecked (the 2.0 control ran on Rhino). Issue [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192).

### Test

For each module (`N/llm` shown; `N/dataStore`, `N/documentCapture` and `N/machineTranslation` differ only in the module name and file name), a 2.0 Suitelet in ECMAScript 5:

```js
/**
 * Hand check (spec #192, batch 8) for noSuiteScript21OnlyModule: N/llm, 2.0.
 * ECMAScript 5 in the 2.0 files, so only the module can fail.
 *
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define(["N/llm"], function (m) {
    return {
        onRequest: function (context) {
            context.response.write(
                JSON.stringify({
                    file: "bps8_m_llm_20",
                    module: "N/llm",
                    typeofModule: typeof m,
                    members: m ? Object.keys(m).sort() : null,
                    promise: typeof Promise,
                    toSource: typeof Object.prototype.toSource,
                }),
            );
        },
    };
});
```

and a 2.1 control:

```js
/**
 * Hand check (spec #192, batch 8) for noSuiteScript21OnlyModule: N/llm, 2.1.
 * ECMAScript 5 in the 2.0 files, so only the module can fail.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/llm"], (m) => ({
    onRequest: (context) =>
        context.response.write(
            JSON.stringify({
                file: "bps8_m_llm_21",
                module: "N/llm",
                typeofModule: typeof m,
                members: m ? Object.keys(m).sort() : null,
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            }),
        ),
}));
```

plus a 2.0 Suitelet with no module (`define([], function () { ... })`, writing `file`, `promise` and `toSource`). One SDF deploy per object: the no-module control, then per module the 2.1 control and the 2.0 file. Each created Suitelet was opened in the browser.

### Results

- 2.0, no module: created (with the 2.0 sunset warning); the page returned `{"file":"bps8_m_none_20","promise":"undefined","toSource":"function"}` (Rhino).
- 2.1, each module: created; each page returned code 200 with `typeofModule` `object` on Graal (`promise` function, `toSource` undefined). Members: `N/dataStore` `getCollection`, `getDatastore`; `N/documentCapture` 9 (`DocumentType`, `Feature`, `FieldType`, `Language`, `documentToStructure`, `documentToText`, `getRemainingConcurrency`, `getRemainingFreeUsage`, `parseResult`); `N/llm` 30; `N/machineTranslation` 3.
- 2.0, each module: FAILED at step 20, `CUSTOM_OBJECT_CREATION`, after the file upload, with the 2.0 sunset warning and the same error as `N/pgp` above (Java object hashes removed):

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"{stack=[Ljava.lang.Object;@<hash>, toJSON=org.mozilla.javascript.InterpretedFunction@<hash>, name=MODULE_DOES_NOT_EXIST, toString=org.mozilla.javascript.InterpretedFunction@<hash>, id=, message=Module does not exist: /SS_SCRIPT_FOR_METADATA.js, TYPE=error.SuiteScriptModuleLoaderError}","message":"","stack":[]}
```

### Explanation and decision

Each of the four modules loads in a 2.1 script in this account, so the 2.0 failure is the version and not a missing feature: under 2.0 the module does not exist, and NetSuite refuses to create the script record. Oracle's table holds for all six modules (`N/crypto/random` in server scripts only; it was not tried in a 2.0 client script). `noSuiteScript21OnlyModule` stays `error` in `recommended`; its comment and the README now say all six are verified.

### Cleanup

Created: the Suitelets `customscript_bps8_m_none_20`, `customscript_bps8_m_ds_21`, `customscript_bps8_m_dc_21`, `customscript_bps8_m_llm_21` and `customscript_bps8_m_mt_21`, with their deployments (`customdeploy_bps8_m_<name>`, status Testing). The four 2.0 module objects (`customscript_bps8_m_*_20`) were refused, so they have no record, but their files were uploaded. Files: `bps8_m_*.js` in `/SuiteScripts/probe192h/`.

Removed: the deployments were deleted with `N/record`, then the script records, then the files and the `probe192h` folder. SuiteQL then counted what was left with the batch's names: scripts `customscript_bps8%`, deployments `customdeploy_bps8%`, custom record types `customrecord_bps8%`, files `bps8%` and folders `probe192h%`. Each count was 0 (re-run 2026-12-17). The account preference "Execute SuiteScript 2.0 Server Scripts as 2.1" was confirmed unchecked.
