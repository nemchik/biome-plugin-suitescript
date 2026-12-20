# A library with a bad header tag or a missing `N/` module

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-18
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet (entry), libraries
- **Probe:** [verification/probes/library-load-tags-and-modules.js](../../../verification/probes/library-load-tags-and-modules.js)
- **Contradictions settled:** none
- **Issue:** [#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)

`minimal` reports only code that is unrunnable (see the glossary). For a file that declares `@NScriptType`, the steps that fail are uploading it and creating its script record; [unrunnable-entry-scripts](unrunnable-entry-scripts.md) tests those. A library has no script record, so the question here is what happens when it is saved and when an entry script loads it: does a bad script type value, a version or script type tag with no value, or a `define` dependency that does not exist make it unrunnable?

## Test

```js
/**
 * What happens when a 2.1 entry script loads a library with a bad header tag or
 * a dependency that does not exist (#257, the minimal preset)? Each case is a
 * library written into the scratch folder and loaded with `require` inside a
 * try/catch, as in amd-module-loading, so a failure stays in its own case:
 * - the script type value is `Bogus` (requireScriptType: does a library with
 *   an unsupported value load, or fail the way an invalid version value does,
 *   docs/verification/results/apiversion-tag-in-library-body.md?);
 * - the version tag, then the script type tag, with no value
 *   (requireApiVersion, requireScriptType);
 * - `N/types` and `N/doesnotexist` as `define` dependencies (noInvalidModules:
 *   n-types-load loaded `N/types` only with a `require` inside an entry
 *   point).
 * Tag names are spelled out only inside the library strings, never in this
 * block's description (automation.md, lesson 17). `@writes` because it saves
 * files with `N/file`; Allow JS / HTML Uploads is needed for a `.js` save
 * (lesson 11).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @timeout 45
 * @rule requireApiVersion
 * @rule requireScriptType
 * @rule noInvalidModules
 */
define(["N/file", "require"], (file, require) => ({
    run(_params, { scratch }) {
        const result = {};
        // Engine report: docs/verification/automation.md, "Engine report".
        result.engine = {
            graal: typeof Graal,
            guess:
                typeof Object.prototype.toSource === "function"
                    ? "2.0"
                    : typeof Promise === "function"
                      ? "2.1"
                      : "unknown",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        };
        /** Saves `<prefix><name>.js` in the scratch folder; returns its module path without `.js`. */
        const save = (name, contents) => {
            const id = file
                .create({
                    contents,
                    fileType: file.Type.JAVASCRIPT,
                    folder: scratch.folderId,
                    name: `${scratch.prefix}${name}.js`,
                })
                .save();
            const path = file.load({ id }).path;
            return `/${path.replace(/^\//, "").replace(/\.js$/, "")}`;
        };
        /** Loads one module with require and describes what happened. */
        const load = (id) => {
            let outcome = "callback not called before require returned";
            try {
                require([id], (m) => {
                    outcome =
                        m === undefined
                            ? "callback: undefined"
                            : { callback: m };
                }, (e) => {
                    outcome = `ERRBACK: ${e?.name}: ${e?.message}`;
                });
            } catch (e) {
                outcome = `THROWS: ${e.name}: ${e.message}`;
            }
            return outcome;
        };
        /** Saves a library and loads it, reporting a failed save on its own. */
        const saveAndLoad = (key, name, contents) => {
            let path;
            try {
                path = save(name, contents);
            } catch (e) {
                result[key] = `SAVE THROWS: ${e.name}: ${e.message}`;
                return;
            }
            result[key] = load(path);
        };
        const body = (name) => `define([], () => ({ name: "${name}" }));\n`;

        saveAndLoad(
            "control: version 2.1, no script type",
            "control",
            `/**\n * @NApiVersion 2.1\n */\n${body("control")}`,
        );
        saveAndLoad(
            "script type value Bogus",
            "type-bogus",
            `/**\n * @NApiVersion 2.1\n * @NScriptType Bogus\n */\n${body("type-bogus")}`,
        );
        saveAndLoad(
            "version tag with no value",
            "version-empty",
            `/**\n * @NApiVersion\n */\n${body("version-empty")}`,
        );
        saveAndLoad(
            "script type tag with no value",
            "type-empty",
            `/**\n * @NApiVersion 2.1\n * @NScriptType\n */\n${body("type-empty")}`,
        );
        saveAndLoad(
            "N/types as a define dependency",
            "dep-types",
            `/**\n * @NApiVersion 2.1\n */\ndefine(["N/types"], (t) => ({ name: "dep-types", dep: typeof t }));\n`,
        );
        saveAndLoad(
            "N/doesnotexist as a define dependency",
            "dep-missing",
            `/**\n * @NApiVersion 2.1\n */\ndefine(["N/doesnotexist"], (t) => ({ name: "dep-missing", dep: typeof t }));\n`,
        );
        return result;
    },
}));
```

## Results

```json
{
    "N/doesnotexist as a define dependency": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/doesnotexist.js",
    "N/types as a define dependency": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/types.js",
    "control: version 2.1, no script type": {
        "callback": {
            "name": "control"
        }
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "script type tag with no value": "SAVE THROWS: FAILED_TO_VALIDATE_SCRIPT_FILE: Failed to validate script file: Unsupported script type \"\" provided for @NScriptType.  Supported script types for SuiteScript Version 2.1 are [[SCHEDULED, CLIENT, MAPREDUCE, SCRIPTLET, RESTLET, USEREVENT, SDFINSTALLATION, TESTPLUGIN, BUNDLEINSTALLATION, PORTLET, MASSUPDATE, PLUGINTYPEIMPL, ACTION, DATASETBUILDER, WORKBOOKBUILDER, RECORDACTION, EXAMPLE, SPASERVERSCRIPT, FIPARSER, FICONNECTIVITY, OCRPLUGIN, CUSTOMGLLINES, TAXCALCULATION, CUSTOMTOOL, PAYMENTGATEWAY, EVENTSUBSCRIBER]].%n%nInvalid JSDoc tag value; valid values are: @NScriptType [promotionsplugin, datasetbuilderplugin, ficonnectivityplugin, shippingpartnersplugin, fiparserplugin, plugintypeimpl, taxcalculationplugin, testplugin, customtool, example, plugintype, clientscript, webapplication, massupdatescript, bankstatementparserplugin, bankconnectivityplugin, portlet, customglplugin, ocrplugin, consolidatedrateadjustorplugin, advancedrevrecplugin, workflowactionscript, customrecordactionscript, paymentgatewayplugin, mapreducescript, workbookbuilderplugin, platformextensionplugin, restlet, emailcaptureplugin, scheduledscript, bundleinstallationscript, sdfinstallationscript, spaserverscript, suitelet, eventsubscriber, usereventscript]",
    "script type value Bogus": "SAVE THROWS: FAILED_TO_VALIDATE_SCRIPT_FILE: Failed to validate script file: Unsupported script type \"Bogus\" provided for @NScriptType.  Supported script types for SuiteScript Version 2.1 are [[SCHEDULED, CLIENT, MAPREDUCE, SCRIPTLET, RESTLET, USEREVENT, SDFINSTALLATION, TESTPLUGIN, BUNDLEINSTALLATION, PORTLET, MASSUPDATE, PLUGINTYPEIMPL, ACTION, DATASETBUILDER, WORKBOOKBUILDER, RECORDACTION, EXAMPLE, SPASERVERSCRIPT, FIPARSER, FICONNECTIVITY, OCRPLUGIN, CUSTOMGLLINES, TAXCALCULATION, CUSTOMTOOL, PAYMENTGATEWAY, EVENTSUBSCRIBER]].%n%nInvalid JSDoc tag value; valid values are: @NScriptType [promotionsplugin, datasetbuilderplugin, ficonnectivityplugin, shippingpartnersplugin, fiparserplugin, plugintypeimpl, taxcalculationplugin, testplugin, customtool, example, plugintype, clientscript, webapplication, massupdatescript, bankstatementparserplugin, bankconnectivityplugin, portlet, customglplugin, ocrplugin, consolidatedrateadjustorplugin, advancedrevrecplugin, workflowactionscript, customrecordactionscript, paymentgatewayplugin, mapreducescript, workbookbuilderplugin, platformextensionplugin, restlet, emailcaptureplugin, scheduledscript, bundleinstallationscript, sdfinstallationscript, spaserverscript, suitelet, eventsubscriber, usereventscript]",
    "version tag with no value": "SAVE THROWS: FAILED_TO_VALIDATE_SCRIPT_FILE: Failed to validate script file: Invalid JSDoc tag value; valid values are: @NApiVersion [2.X, 2.x, 2.0, 2.1]"
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "ADMI_ALLOW_JS_HTML_UPLOAD": "FULL"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4810,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

`N/file` refuses to save a library whose script type value is unsupported or empty, or whose version tag is empty, with the same `FAILED_TO_VALIDATE_SCRIPT_FILE` messages the File Cabinet and SDF give for an entry script ([unrunnable-entry-scripts](unrunnable-entry-scripts.md)). NetSuite validates the header of every `.js` file it saves, not only of files with a script record. The message holds two lists. The first, `Supported script types for SuiteScript Version 2.1 are [[...]]`, gives NetSuite's internal names of the types a 2.1 file may have; the second, `valid values are: @NScriptType [...]`, gives the `@NScriptType` values the tag validator knows (apparently in any version, since it holds values whose types the first list leaves out; unverified). A value in the second list can still be refused in a 2.1 file: `emailcaptureplugin`, `consolidatedrateadjustorplugin`, `promotionsplugin`, `shippingpartnersplugin` and `bankstatementparserplugin`, none of whose types is in the first list, were ([nscripttype-value-case](nscripttype-value-case.md), C-033; note added 2026-12-20, #257). The second list includes `ficonnectivityplugin` and `fiparserplugin`, whose types (`FICONNECTIVITY`, `FIPARSER`) are in the first, and which `requireScriptType` reports as invalid today.

A library that names `N/types` or a module that does not exist as a `define` dependency saves, then throws `MODULE_DOES_NOT_EXIST` every time it is loaded, before its factory runs. [n-types-load](n-types-load.md) loaded `N/types` only with a `require` inside an entry point; as a `define` dependency it does not exist.

An SDF deploy is the one path not tested here: it uploaded a library with a bogus script type without complaint ([unrunnable-entry-scripts](unrunnable-entry-scripts.md)), so such a library can reach the File Cabinet, and then every entry script that lists it as a dependency is refused.

## Decision

An empty `@NApiVersion`, an empty `@NScriptType` and an unsupported `@NScriptType` value are unrunnable in any file, libraries included, so they go in `minimal`: `requireValidApiVersion` reports an empty or invalid version in every file, and `noUnsupportedScriptType` an empty or unsupported script type in every 2.1 file (only 2.1 files were tested). `noUnknownModuleDependency` reports `N/types` and unknown `N/` modules as `define` dependencies in every file, in `minimal`. `noUnsupportedScriptType` takes its list of values from the second list in this message, so it accepts `FiConnectivityPlugin` and `FiParserPlugin`; the same false report in `requireScriptType` is a separate issue. The expected output is in `library-load-tags-and-modules.expect.json`.

**What "unknown" means (note added 2026-12-20, #265).** The test tried only made-up names (`N/bogus`, `N/doesnotexist`), so it shows that a module NetSuite lacks makes the file unrunnable, not which modules NetSuite has. `noUnknownModuleDependency` assumes the known list is complete: the modules `@hitc/netsuite-types` declares plus those Oracle documents ("SuiteScript 2.1 Modules" and "N/commerce Modules", read in full on 2026-12-20; every module there was already in the typings). A real module missing from both, or newer than both, would be reported in error. Whoever finds one opens an issue, and the module goes into `ORACLE_MODULES` in `scripts/sync-modules.ts`, then `npm run sync-modules`.
