# An entry script with an invalid `@NApiVersion` value: upload, script record and SDF

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: SuiteCloud `project:deploy` of a throwaway SDF project, one Suitelet object at a time (status Testing); the same file uploaded through the File Cabinet's New File page and picked on Customization > Scripting > Scripts > New > Create Script Record. Everything was deleted afterwards (see Cleanup)
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's [Entry Point Script Validation Error Reference](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html) lists INVALID_API_VERSION on upload: "Valid values are: 2.0, 2.1, 2.x, and 2.X". `requireApiVersion` reports an `@NApiVersion` value outside those as `error` on Oracle's word. A missing tag was settled in [missing-apiversion-tag](missing-apiversion-tag.md) (read as 1.0), and `@NApiVersion 1.0` in [sdf-validate-tags](sdf-validate-tags.md) (C-034); a value that is neither had not been tried. No file's description names a tag.

## Test

`bps9_v30.js` (the value 3.0; `bps9_v22.js` is the same with `2.2` and `bps9_v22` in the body, and the control `bps9_v21.js` the same with `2.1`):

```js
/**
 * Hand check (spec #192, batch 9): version value 3.0.
 *
 * @NApiVersion 3.0
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest: (context) =>
        context.response.write(JSON.stringify({ file: "bps9_v30", ok: true })),
}));
```

SDF: one `<suitelet>` object per file (`customscript_bps9_v30`, `_v22`, `_v21`, no `<defaultfunction>`), plus `customscript_bps9_v30_df`, the same file with `<defaultfunction>onRequest</defaultfunction>` in case SDF read the file as 1.0 and asked for it:

```xml
<suitelet scriptid="customscript_bps9_v30_df">
  <name>bps9_v30_df</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/probe192i/bps9_v30.js]</scriptfile>
  <defaultfunction>onRequest</defaultfunction>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bps9_v30_df">
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <status>TESTING</status>
      <title>t</title>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

UI: a copy of `bps9_v30.js` (`bps9_v30_ui.js`) uploaded with the File Cabinet's New File page (Attach From Computer); `bps9_v30.js` picked on Scripts > New and Create Script Record clicked.

## Results

SDF, one deploy per object:

- `v21` (control): SUCCESS; record `SCRIPTLET`, API version 2.1.
- `v30` and `v22`: FAILED at step 6, `CUSTOM_OBJECT_VALIDATION`, before any upload:

```text
1. ~/Objects/customscript_bps9_v30.xml (1 error(s), 1 warning(s))
  - ERROR: The object field defaultfunction is missing.
  - WARNING: The project contains SuiteScript 1.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible.
```

- `v30_df`: local validation passed (with the same 1.0 warning), step 19 `FILE_UPLOAD` succeeded (`bps9_v30.js` saved in the File Cabinet), and step 20 `CUSTOM_OBJECT_CREATION` failed; no record was created:

```text
ERROR: An error occurred during custom object creation.
Details: Failed to validate script file: Invalid JSDoc tag value; valid values are: @NApiVersion [2.X, 2.x, 2.0, 2.1]
File: ~/Objects/customscript_bps9_v30_df.xml
Object: customscript_bps9_v30_df (suitelet)
```

UI:

- File Cabinet upload of `bps9_v30_ui.js`: refused with a notice page, "Failed to validate script file: Invalid JSDoc tag value; valid values are: @NApiVersion [2.X, 2.x, 2.0, 2.1]". The file was not saved (SuiteQL found only `bps9_v21.js` and `bps9_v30.js`, both from SDF).
- Create Script Record for `bps9_v30.js`: the page showed "@NApiVersion value is invalid: 3.0; valid values are [2.X, 2.x, 2.0, 2.1]." and no record was saved.

## Explanation

Oracle's INVALID_API_VERSION claim holds, with the same list of valid values: NetSuite refuses a `3.0` value on File Cabinet upload, at Create Script Record and at SDF object creation. SuiteCloud's local validation does not know the value: it reads it as SuiteScript 1.0, as it reads a missing tag, and asks for `defaultfunction`. Given one, its file-upload step does not judge the tag either (as with `@NScriptType`, `automation.md` lesson 19), and the server refuses the object. `2.2` failed the same way as `3.0` in SDF's local validation; it was not tried in the UI.

Unlike a missing tag, which uploads and becomes a 1.0 script that fails at run ([missing-apiversion-tag](missing-apiversion-tag.md)), an invalid value never becomes a script record at all.

## Decision

`requireApiVersion` stays `error` in `recommended`. Its source comment now cites this page: an invalid value is refused on upload, at script record creation and at SDF object creation (verified), not only on Oracle's word. The page is added to its verifications, and [missing-apiversion-tag](missing-apiversion-tag.md) links it.

## Cleanup

Created by SDF: the Suitelet `customscript_bps9_v21` with its deployment `customdeploy_bps9_v21` (status Testing), and the files `bps9_v21.js` and `bps9_v30.js` in `/SuiteScripts/probe192i/` (the `v30_df` deploy uploaded its file before object creation failed). `bps9_v22.js` was never uploaded (SDF failed before upload); `bps9_v30_ui.js` was refused by the File Cabinet; Create Script Record saved nothing.

Removed (2026-12-17, with the batch's other kit, [client-recalc-not-called](client-recalc-not-called.md)): the deployment was deleted with `N/record` (found with `N/search`), the script record by posting its edit form with `delete=Delete`, the files by posting their edit forms with `delete_media=Delete`, and the `probe192i` folder with `N/record`. SuiteQL then counted scripts `customscript_bps9%`, deployments `customdeploy_bps9%`, files `bps9%` and folders `probe192i%`: each 0.
