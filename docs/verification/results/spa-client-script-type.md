# `@NScriptType SpaClientScript` on a single page application's client file

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: a `<singlepageapp>` object and its two files in a throwaway SDF project (SuiteCloud `project:validate` and `project:deploy`), the SPA opened in the logged-in browser, and File Cabinet uploads through the UI's upload form; everything deleted afterwards
- **Script type:** SPA client script (and its SPA server script)
- **Contradictions settled:** C-022
- **Issue:** [#236](https://github.com/nemchik/biome-plugin-suitescript/issues/236) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)); earlier [#210](https://github.com/nemchik/biome-plugin-suitescript/issues/210)

The SAFE guide's script-type table lists `SpaClientScript` as an `@NScriptType` value; its own SPA section and pitfall 56 say the SPA client file carries no `@NScriptType`, and Oracle's SPA client script page shows the file with no JSDoc tags (C-022). An earlier SDF deploy failed before reading the file ([sdf-validate-tags](sdf-validate-tags.md)).

## Test

The SPA client file, tagged:

```js
/**
 * Check 5 (#236, C-022): SPA client script tagged with the SpaClientScript type (rerun).
 *
 * @NApiVersion 2.1
 * @NScriptType SpaClientScript
 */
define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.run = void 0;
    const run = (context) => {
        window.bps3Spa = {
            ran: true,
            keys: context ? Object.keys(context) : [],
        };
        return context;
    };
    exports.run = run;
});
```

The SPA server file:

```js
/**
 * Check 5 (#236, C-022): SPA server script for the SpaClientScript check.
 *
 * @NApiVersion 2.1
 * @NScriptType SpaServerScript
 */
define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.initializeSpa = void 0;
    const initializeSpa = (context) => {
        return context;
    };
    exports.initializeSpa = initializeSpa;
});
```

The SDF object:

```xml
<singlepageapp scriptid="custspa_bps3">
  <name>bps3 spa</name>
  <url>bps3-probe-spa</url>
  <folder>[/SuiteScripts/probe192c/spa/]</folder>
  <clientscriptfile>[/SuiteScripts/probe192c/spa/bps3_spa_client.js]</clientscriptfile>
  <serverscriptfile>[/SuiteScripts/probe192c/spa/bps3_spa_server.js]</serverscriptfile>
  <loglevel>DEBUG</loglevel>
  <audienceallroles>F</audienceallroles>
</singlepageapp>
```

Controls: the same client file without the `@NScriptType` line; the client file as an ES module (`export const run = ...`); an unreferenced file in the same SDF project tagged `@NScriptType Bogus` (`define([], () => ({ onRequest: () => {} }));`); and File Cabinet uploads through the UI of the tagged client file (into the SuiteScripts folder and into the SPA's own folder), of the `Bogus` file, and of a file tagged `@NScriptType Suitelet`.

## Results

**SDF.** `project:validate`: SUCCESS, `CUSTOM_OBJECT_VALIDATION --- custspa_bps3 (singlepageapp)` and `CUSTOM_OBJECT_ACCOUNT_VALIDATION --- custspa_bps3 (singlepageapp)` passed. `project:deploy`: SUCCESS, `CUSTOM_OBJECT_CREATION --- custspa_bps3 (singlepageapp)`. The control: the `Bogus` file deployed with SUCCESS too (`FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/probe192c/bps3_sdf_bogus.js`).

**File Cabinet upload (UI).** The tagged client file was **not saved**, in either folder:

```text
Notice Failed to validate script file: Unsupported script type "SpaClientScript" provided for @NScriptType. Supported script types for SuiteScript Version 2.1 are [[SCHEDULED, CLIENT, MAPREDUCE, SCRIPTLET, RESTLET, USEREVENT, SDFINSTALLATION, TESTPLUGIN, BUNDLEINSTALLATION, PORTLET, MASSUPDATE, PLUGINTYPEIMPL, ACTION, DATASETBUILDER, WORKBOOKBUILDER, RECORDACTION, EXAMPLE, SPASERVERSCRIPT, FIPARSER, FICONNECTIVITY, OCRPLUGIN, CUSTOMGLLINES, TAXCALCULATION, CUSTOMTOOL, PAYMENTGATEWAY, EVENTSUBSCRIBER]].%n%nInvalid JSDoc tag value; valid values are: @NScriptType [promotionsplugin, datasetbuilderplugin, ficonnectivityplugin, shippingpartnersplugin, fiparserplugin, plugintypeimpl, taxcalculationplugin, testplugin, customtool, example, plugintype, clientscript, webapplication, massupdatescript, bankstatementparserplugin, bankconnectivityplugin, portlet, customglplugin, ocrplugin, consolidatedrateadjustorplugin, advancedrevrecplugin, workflowactionscript, customrecordactionscript, paymentgatewayplugin, mapreducescript, workbookbuilderplugin, platformextensionplugin, restlet, emailcaptureplugin, scheduledscript, bundleinstallationscript, sdfinstallationscript, spaserverscript, suitelet, eventsubscriber, usereventscript]
```

The `Bogus` file was not saved either (the same notice); the `Suitelet` file was saved.

**Runtime (opening the SPA).**

1. Tagged AMD file, the first load right after creation (the file above without the `window.bps3Spa` line): the page showed "SPA client script" and `The entry point function cannot be called: no define function found.`
2. Tagged, as an ES module: the same message.
3. Untagged AMD file (control): ran. `window.bps3Spa` was `{"ran":true,"keys":["baseUrl","uifContext","setLayout","setContent","setSupportedThemes"]}`.
4. Tagged AMD file again (the file above): ran, with the same `window.bps3Spa`.

## Explanation

The two sides of C-022 are each partly right, and the safe advice is the SPA section's:

- **NetSuite does not accept `SpaClientScript` as an `@NScriptType` value where it checks one.** File Cabinet upload rejects it as an unsupported 2.1 script type, exactly as it rejects `Bogus`. Its list of valid values (lower case) has `spaserverscript` but no `spaclientscript`. So the SAFE guide's script-type table is wrong to list it, and a file tagged with it can not be uploaded through the File Cabinet UI.
- **SDF and the SPA runtime do not care.** SDF validated and deployed the `<singlepageapp>` whose client file carries the tag, but SDF does not judge the type tag of uploaded files at all (the `Bogus` file uploaded too); only script objects judge it, and a `<singlepageapp>` does not. The SPA loaded the tagged AMD client and ran its `run` export, the same as the untagged one.

The first load's "no define function found" was not reproduced: the same tagged file (plus one marker line) ran on the next load, so it was not the tag; its cause is unknown (perhaps the first load right after creation). The ES-module failure is expected: the SPA loader wants an AMD module, as Oracle's samples (compiled from TypeScript) produce.

NetSuite's own list adds four values that no source here lists (`webapplication`, `bankconnectivityplugin`, `advancedrevrecplugin`, `platformextensionplugin`); they were not tested as tags here and were not added to `requireScriptType` then (later: [nscripttype-value-case](nscripttype-value-case.md), second round and the decision of 2026-12-20).

## Decision

C-022 is verified: `SpaClientScript` is not a valid `@NScriptType` value; the SPA client file carries no `@NScriptType`, as Oracle's SPA client script page and the SAFE guide's SPA section say. `requireScriptType` already reports `SpaClientScript` as invalid and leaves an untagged SPA client file alone (#210), so no rule changes; its source comment now cites this page.
