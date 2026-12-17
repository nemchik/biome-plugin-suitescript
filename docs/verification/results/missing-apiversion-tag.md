# An entry script with no `@NApiVersion` tag: upload, script record and SDF

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: SuiteCloud `project:deploy` of a throwaway SDF project, one Suitelet object at a time (status Testing), each created record read with SuiteQL (`script.scripttype`, `script.apiversion`) and its deployment opened in the browser; the same files uploaded through the File Cabinet's New File page into a separate folder, then Customization > Scripting > Scripts > New > Create Script Record. Everything was deleted afterwards (see Cleanup)
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#209](https://github.com/nemchik/biome-plugin-suitescript/issues/209)

Oracle's [Entry Point Script Validation Error Reference](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html) says FAILED_TO_VALIDATE_SCRIPT_FILE occurs on upload "if your script is formatted correctly for SuiteScript 2.1 in all ways except that it is missing the @NApiVersion JSDoc tag". The upgrade skill (validation check #3, Critical) and the [JSDoc tags page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html) ("Required for entry point scripts") make no claim about what NetSuite does. Already settled elsewhere: a description line that mentions the tag above the real one makes SDF read the file as SuiteScript 1.0 ([script-record-api-version](script-record-api-version.md)), and `@NApiVersion 1.0` is read as 1.0 ([sdf-validate-tags](sdf-validate-tags.md), C-034). A file with no tag at all had not been tried. No file's description names a tag.

## Test

`bps8_t_both.js` (control, both tags):

```js
/**
 * Hand check (spec #192, batch 8): control, both tags.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest: (context) =>
        context.response.write(
            JSON.stringify({
                file: "bps8_t_both",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            }),
        ),
}));
```

`bps8_t_noapi_arrow.js` (no version tag, 2.1 syntax, so "formatted correctly for SuiteScript 2.1 in all ways except"):

```js
/**
 * Hand check (spec #192, batch 8): no version tag; modern syntax.
 *
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest: (context) =>
        context.response.write(
            JSON.stringify({
                file: "bps8_t_noapi_arrow",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            }),
        ),
}));
```

`bps8_t_noapi_es5.js` (no version tag, ECMAScript 5):

```js
/**
 * Hand check (spec #192, batch 8): no version tag; ECMAScript 5.
 *
 * @NScriptType Suitelet
 */
define([], function () {
    return {
        onRequest: function (context) {
            context.response.write(
                JSON.stringify({
                    file: "bps8_t_noapi_es5",
                    promise: typeof Promise,
                    toSource: typeof Object.prototype.toSource,
                }),
            );
        },
    };
});
```

`bps8_t_none.js` (neither tag, ECMAScript 5):

```js
/**
 * Hand check (spec #192, batch 8): neither tag; ECMAScript 5.
 */
define([], function () {
    return {
        onRequest: function (context) {
            context.response.write(
                JSON.stringify({
                    file: "bps8_t_none",
                    promise: typeof Promise,
                    toSource: typeof Object.prototype.toSource,
                }),
            );
        },
    };
});
```

SDF: one `<suitelet>` object per file (`customscript_bps8_t_<file>`, no `<defaultfunction>`), plus `customscript_bps8_t_noapi_es5_df` and `customscript_bps8_t_none_df`, the same with `<defaultfunction>onRequest</defaultfunction>` in case SDF read the file as 1.0 and asked for it:

```xml
<suitelet scriptid="customscript_bps8_t_none_df">
  <name>bps8_t_none_df</name>
  <defaultfunction>onRequest</defaultfunction>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/probe192h/bps8_t_none.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bps8_t_none_df">
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <status>TESTING</status>
      <title>t</title>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

UI: `bps8_t_noapi_arrow.js` and `bps8_t_noapi_es5.js` uploaded to a new folder with the File Cabinet's New File page, then each picked on Scripts > New and Create Script Record clicked.

## Results

SDF, one deploy per object:

- `both`: SUCCESS; record `SCRIPTLET`, API version 2.1; the page returned `{"file":"bps8_t_both","promise":"function","toSource":"undefined"}` (Graal).
- `noapi_arrow`, `noapi_es5` and `none`: FAILED at step 6, `CUSTOM_OBJECT_VALIDATION`, before any upload:

```text
1. ~/Objects/customscript_bps8_t_noapi_arrow.xml (1 error(s), 1 warning(s))
  - ERROR: The object field defaultfunction is missing.
  - WARNING: The project contains SuiteScript 1.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible.
```

- `noapi_es5_df` and `none_df`: SUCCESS, with the same 1.0 warning; each record `SCRIPTLET`, API version 1.0. Opening the deployment returned HTTP 500 with the notice:

```text
Notice (SuiteScript) ReferenceError: "define" is not defined. (bps8_t_noapi_es5.js$<N>#6)
```

and, for `none_df`, `ReferenceError: "define" is not defined. (bps8_t_none.js#4)`.

UI:

- File Cabinet upload of `noapi_arrow` and `noapi_es5`: each saved silently (no notice; no FAILED_TO_VALIDATE_SCRIPT_FILE).
- Create Script Record for each: the page moved on to "Select 1.0 Script Type" (the list of 1.0 script types: Suitelet, RESTlet, User Event, ...), with no error.

## Explanation

A 2.1-style entry file with no `@NApiVersion` is read as a SuiteScript 1.0 script on every path. The File Cabinet does not raise Oracle's FAILED_TO_VALIDATE_SCRIPT_FILE on upload, for 2.1 syntax or ECMAScript 5: Oracle's claim did not hold in this account. Create Script Record treats the file as 1.0, and SDF asks for the 1.0 `defaultfunction`. Given one, SDF creates a 1.0 script record, and the script then fails at its first run, because SuiteScript 1.0 has no `define`.

So the file is still broken, as the upgrade skill's "Critical" implies, but the failure is not an upload error: the file becomes a 1.0 script that cannot run (and that SuiteScript 1.0's sunset in 2028.2 would retire anyway). An invalid value (`3.0`) is different: it is refused on upload and at script record creation, as Oracle says ([apiversion-invalid-value](apiversion-invalid-value.md)).

## Decision

`requireApiVersion` stays `error` in `recommended`. Its source comment now cites this page and corrects the reason: a missing tag makes the file a SuiteScript 1.0 script whose `define` fails at run, not an upload error (Oracle's FAILED_TO_VALIDATE_SCRIPT_FILE was not raised). The message does not mention the upload, so it is unchanged. The README drops the "unverified" mark for the missing tag.

## Cleanup

Created by SDF: the Suitelets `customscript_bps8_t_both`, `customscript_bps8_t_noapi_es5_df` and `customscript_bps8_t_none_df`, with their deployments `customdeploy_bps8_t_both`, `customdeploy_bps8_t_noapi_es5_df` and `customdeploy_bps8_t_none_df` (status Testing); the objects that failed created no record. Their script files (`bps8_t_*.js`) in `/SuiteScripts/probe192h/`. Created in the UI: copies of the files uploaded into `/SuiteScripts/probe192h-ui/`; Create Script Record stopped at the 1.0 script type list or the error, so no script record was saved from the UI.

Removed: the deployments were deleted with `N/record`, then the script records, then the files and both folders. SuiteQL then counted what was left with the batch's names: scripts `customscript_bps8%`, deployments `customdeploy_bps8%`, custom record types `customrecord_bps8%`, files `bps8%` and folders `probe192h%`. Each count was 0 (re-run 2026-12-17). The account preference "Execute SuiteScript 2.0 Server Scripts as 2.1" was confirmed unchecked.
