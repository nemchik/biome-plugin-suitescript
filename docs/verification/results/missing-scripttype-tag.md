# A 2.1 entry script with no `@NScriptType` tag: upload, script record and SDF

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: SuiteCloud `project:deploy` of a throwaway SDF project with one Suitelet object (status Testing); the same file uploaded through the File Cabinet's New File page into a separate folder, then Create Script Record. The same run as [missing-apiversion-tag](missing-apiversion-tag.md); everything was deleted afterwards (see Cleanup)
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#210](https://github.com/nemchik/biome-plugin-suitescript/issues/210)

Oracle's [Entry Point Script Validation Error Reference](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html): MISSING_SCRIPT_TYPE "occurs if you try to create a script record for a SuiteScript 2.1 script that doesn't include the @NScriptType JSDoc tag". The upgrade skill (validation check #4, Critical) and the [JSDoc tags page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html) ("Required for entry point scripts") make no claim about what NetSuite does.

## Test

`bps8_t_notype.js` (version tag only; its description names no tag):

```js
/**
 * Hand check (spec #192, batch 8): version tag only; no script type tag.
 *
 * @NApiVersion 2.1
 */
define([], () => ({
    onRequest: (context) =>
        context.response.write(
            JSON.stringify({
                file: "bps8_t_notype",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            }),
        ),
}));
```

The control, `bps8_t_both.js` with both tags, is on [missing-apiversion-tag](missing-apiversion-tag.md).

SDF: a `<suitelet>` object `customscript_bps8_t_notype` with the file as its script file and one Testing deployment. UI: the file uploaded with the File Cabinet's New File page, then Create Script Record clicked from the Upload Script File page (Scripts > New).

## Results

SDF (the control `both` deployed and ran on Graal):

```text
Status: FAILED
Steps: 19/21 successful
...
Step 19: FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/probe192h/bps8_t_notype.js (succeeded)
Step 20: CUSTOM_OBJECT_CREATION --- customscript_bps8_t_notype (suitelet) (failed)
...
ERROR: An error occurred during custom object creation.
Details: @NScriptType is mandatory for SuiteScript 2.x entry point scripts.
File: ~/Objects/customscript_bps8_t_notype.xml
Object: customscript_bps8_t_notype (suitelet)
```

UI:

- File Cabinet upload: saved silently, no notice.
- Create Script Record from the Upload Script File page: a red banner "Error @NScriptType is mandatory for SuiteScript 2.x entry point scripts.", and the page stayed on Upload Script File.
- Opening the script record page for the file directly (`script.nl?scriptfile=<ID>`) skipped that check and showed "Select 1.0 Script Type".

## Explanation

Oracle's claim holds in substance: NetSuite will not create a script record for a 2.1 file with no `@NScriptType`, both in SDF (at object creation, after the file was uploaded) and at Create Script Record. The message is "@NScriptType is mandatory for SuiteScript 2.x entry point scripts.", not the code name MISSING_SCRIPT_TYPE. The upload itself passes. The check runs when the Upload Script File page is submitted; a direct visit to the script record page with the file's id skipped it and offered 1.0 script types instead, which is a way around the check, not a way to make the file work.

## Decision

`requireScriptType` stays `error` in `recommended`, its message unchanged. Its source comment now cites this page for the missing tag, and the README drops the "unverified" mark.

## Cleanup

Created: `customscript_bps8_t_notype` was refused, so it has no record; its file `bps8_t_notype.js` was uploaded to `/SuiteScripts/probe192h/` by SDF and a copy to `/SuiteScripts/probe192h-ui/` in the UI, where Create Script Record stopped at the error. The rest of the run is listed in [missing-apiversion-tag](missing-apiversion-tag.md#cleanup).

Removed: the files and both folders were deleted, with the rest of that run. SuiteQL then counted what was left with the batch's names: scripts `customscript_bps8%`, deployments `customdeploy_bps8%`, custom record types `customrecord_bps8%`, files `bps8%` and folders `probe192h%`. Each count was 0 (re-run 2026-12-17). The account preference "Execute SuiteScript 2.0 Server Scripts as 2.1" was confirmed unchecked.
