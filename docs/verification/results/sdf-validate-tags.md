# Tag-name case, `@NScriptType` value case, `@NApiVersion 1.0`, and 2.1 plug-in and SPA script types in SDF

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** SuiteCloud CLI 4.1.1 `project:deploy` of one disposable SDF script object per file (a hand check, not a runner probe); script records then read with SuiteQL on `script`, and the Suitelets called over HTTP in the browser
- **Script type:** Suitelet, CustomGLPlugin, SpaClientScript
- **Contradictions settled:** C-033, C-034, C-041 (C-022 tried, not settled)
- **Issue:** [#236](https://github.com/nemchik/biome-plugin-suitescript/issues/236), [#209](https://github.com/nemchik/biome-plugin-suitescript/issues/209), [#210](https://github.com/nemchik/biome-plugin-suitescript/issues/210)

**Correction (#192, 2026-12-16).** This page first concluded that SDF rejects a lower-case `@NScriptType` value. That result was an artifact of the test file: `v_tagvalue_scripttype_lower.js` mentions `@NScriptType` in its description ("a lower-case @NScriptType value. Expected to pass ..."), above the real tag, and SDF reads the first `@NScriptType` in the block, so it read the value `value.` and rejected it. A rerun with clean files found the value case-insensitive in SDF and in the File Cabinet ([nscripttype-value-case](nscripttype-value-case.md)). The explanation and decision below are corrected; the Results are left as recorded.

## Test

A plain `suitecloud project:validate` over the files with no script objects returned success with no errors, no warnings and no file named: SDF validation does not read a file no object references. So each file got its own SDF project object, deployed one at a time with `project:deploy` (which always validates on the server first):

- the Suitelets: a `<suitelet>` object whose `<scriptfile>` is the file, with one `<scriptdeployment>` in Testing status;
- `v_custom_gl_21.js`: a `<customglplugin>` object (the manifest must declare the `CUSTOMGLLINES` feature as required);
- `v_spa_client.js`: a `<singlepageapp>` object with a name, a URL and the file as its client script file.

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked. The same batch held files for other tickets (`const`, arrow functions, `N/pgp` and `N/crypto/random` in 2.0 files, a named `define`, a `.js` dependency); their results belong to #239 and #235 and are not repeated here.

`control_21_sl.js`:

```js
/**
 * Control: a plain 2.1 Suitelet that should pass validation. If the validate
 * run says nothing about any file, compare with this one.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest: ({ response }) => response.write("control 2.1"),
}));
```

`control_20_sl.js`:

```js
/**
 * Control: a plain 2.0 Suitelet in ECMAScript 5 that should pass validation.
 *
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define([], function () {
    return {
        onRequest: function (context) {
            context.response.write("control 2.0");
        },
    };
});
```

`v_tagname_napiversion_upper.js`:

```js
/**
 * Spec #192 (tag-name case): is the tag name `@NAPIVersion` (Oracle's custom
 * record action template spelling) read as @NApiVersion? The arrow function
 * passes only if the file is read as 2.1; compare with control_21_sl.js.
 *
 * @NAPIVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest: ({ response }) => response.write("NAPIVersion tag name"),
}));
```

`v_tagname_nscripttype_lower.js`:

```js
/**
 * Spec #192 (tag-name case): is a lower-case tag name `@nscripttype` read as
 * @NScriptType? Compare with control_21_sl.js.
 *
 * @NApiVersion 2.1
 * @nscripttype Suitelet
 */
define([], () => ({
    onRequest: ({ response }) =>
        response.write("lower-case nscripttype tag name"),
}));
```

`v_tagvalue_scripttype_lower.js`:

```js
/**
 * Spec #192 (value case, Oracle: "isn't case sensitive"): a lower-case
 * @NScriptType value. Expected to pass like control_21_sl.js.
 *
 * @NApiVersion 2.1
 * @NScriptType suitelet
 */
define([], () => ({
    onRequest: ({ response }) => response.write("lower-case suitelet value"),
}));
```

`v_api_1_0_sl.js`:

```js
/**
 * #209, C-034: is `@NApiVersion 1.0` accepted, or INVALID_API_VERSION?
 * ECMAScript 5 so only the tag can fail.
 *
 * @NApiVersion 1.0
 * @NScriptType Suitelet
 */
define([], function () {
    return {
        onRequest: function (context) {
            context.response.write("1.0 tag");
        },
    };
});
```

`v_custom_gl_21.js`:

```js
/**
 * #210, C-033: is a 2.1 Custom GL Lines plug-in accepted (Oracle's plug-in
 * list says 1.0 only; the JSDoc tags page lists CustomGLPlugin for 2.x)?
 *
 * @NApiVersion 2.1
 * @NScriptType CustomGLPlugin
 */
define([], () => ({
    customizeGlImpact: (context) => context,
}));
```

`v_spa_client.js`:

```js
/**
 * #210, C-022: is `SpaClientScript` an accepted @NScriptType value?
 *
 * @NApiVersion 2.1
 * @NScriptType SpaClientScript
 */
define([], () => ({
    run: (context) => context,
}));
```

## Results

The two controls were created as script records (`control_20_sl` with SDF's warning that "The project contains SuiteScript 2.0 script files. These scripts will stop working in NetSuite 2028.2"). Raw SDF output for the files this page is about (two account lines hidden by the wrapper):

`v_tagname_napiversion_upper`:

```text
DEPLOY SUMMARY
Status: SUCCESS
Steps: 20/20 successful
Validation Results: 0 error(s), 0 warning(s)
SDF Errors: none
Timestamp: Dec 16, 2026, 3:24:21 PM EST
(account line hidden)
(account line hidden)
Role: Administrator
Project Name: bps-probe192-validate-project
------------------------------------------------------------
OK Step 1: PROJECT_VALIDATION
OK Step 2: MANIFEST_VALIDATION
OK Step 3: DEPLOY_FILE_VALIDATION
OK Step 4: CONFIGURATION_VALIDATION
OK Step 5: CUSTOM_OBJECT_VALIDATION
OK Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bpsv_tnapiup (suitelet)
OK Step 7: FILE_VALIDATION
OK Step 8: FOLDER_VALIDATION
OK Step 9: TRANSLATION_IMPORT_VALIDATION
OK Step 10: TRANSLATION_REFERENCE_VALIDATION
OK Step 11: PREFERENCE_VALIDATION
OK Step 12: FLAG_VALIDATION
OK Step 13: ACP_SPECIFIC_VALIDATION
OK Step 14: PROJECT_ACCOUNT_VALIDATION
OK Step 15: ACCOUNT_SETTINGS_VALIDATION
OK Step 16: CUSTOM_OBJECT_ACCOUNT_VALIDATION
OK Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bpsv_tnapiup (suitelet)
OK Step 18: BEGIN_DEPLOYMENT --- bps-probe192-validate-project
OK Step 19: CUSTOM_OBJECT_CREATION --- customscript_bpsv_tnapiup (suitelet)
OK Step 20: CUSTOM_OBJECT_CREATION --- customscript_bpsv_tnapiup.customdeploy_bpsv_tnapiup (scriptdeployment)
```

`v_tagname_nscripttype_lower`:

```text
DEPLOY SUMMARY
Status: SUCCESS
Steps: 20/20 successful
Validation Results: 0 error(s), 0 warning(s)
SDF Errors: none
Timestamp: Dec 16, 2026, 3:24:35 PM EST
(account line hidden)
(account line hidden)
Role: Administrator
Project Name: bps-probe192-validate-project
------------------------------------------------------------
OK Step 1: PROJECT_VALIDATION
OK Step 2: MANIFEST_VALIDATION
OK Step 3: DEPLOY_FILE_VALIDATION
OK Step 4: CONFIGURATION_VALIDATION
OK Step 5: CUSTOM_OBJECT_VALIDATION
OK Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bpsv_tnstlow (suitelet)
OK Step 7: FILE_VALIDATION
OK Step 8: FOLDER_VALIDATION
OK Step 9: TRANSLATION_IMPORT_VALIDATION
OK Step 10: TRANSLATION_REFERENCE_VALIDATION
OK Step 11: PREFERENCE_VALIDATION
OK Step 12: FLAG_VALIDATION
OK Step 13: ACP_SPECIFIC_VALIDATION
OK Step 14: PROJECT_ACCOUNT_VALIDATION
OK Step 15: ACCOUNT_SETTINGS_VALIDATION
OK Step 16: CUSTOM_OBJECT_ACCOUNT_VALIDATION
OK Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bpsv_tnstlow (suitelet)
OK Step 18: BEGIN_DEPLOYMENT --- bps-probe192-validate-project
OK Step 19: CUSTOM_OBJECT_CREATION --- customscript_bpsv_tnstlow (suitelet)
OK Step 20: CUSTOM_OBJECT_CREATION --- customscript_bpsv_tnstlow.customdeploy_bpsv_tnstlow (scriptdeployment)
```

`v_tagvalue_scripttype_lower`:

```text
DEPLOY SUMMARY
Status: FAILED
Steps: 10/13 successful
Validation Results: 1 error(s), 0 warning(s)
SDF Errors: present
Timestamp: Dec 16, 2026, 3:24:57 PM EST
(account line hidden)
(account line hidden)
Role: Administrator
Project Name: bps-probe192-validate-project
------------------------------------------------------------
FAIL Step 1: PROJECT_VALIDATION
OK Step 2: MANIFEST_VALIDATION
OK Step 3: DEPLOY_FILE_VALIDATION
OK Step 4: CONFIGURATION_VALIDATION
FAIL Step 5: CUSTOM_OBJECT_VALIDATION
FAIL Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bpsv_tvstlow (suitelet)
OK Step 7: FILE_VALIDATION
OK Step 8: FOLDER_VALIDATION
OK Step 9: TRANSLATION_IMPORT_VALIDATION
OK Step 10: TRANSLATION_REFERENCE_VALIDATION
OK Step 11: PREFERENCE_VALIDATION
OK Step 12: FLAG_VALIDATION
OK Step 13: CIRCULAR_DEPENDENCY_VALIDATION

Issues by file:
1. ~/Objects/customscript_bpsv_tvstlow.xml (1 error(s), 0 warning(s))
  - ERROR: The @NScriptType in the SuiteScripts/probe192-validate/v_tagvalue_scripttype_lower.js script must be set to one of the following values: suitelet
```

`v_api_1_0_sl`:

```text
DEPLOY SUMMARY
Status: FAILED
Steps: 10/13 successful
Validation Results: 1 error(s), 1 warning(s)
SDF Errors: present
Timestamp: Dec 16, 2026, 3:23:11 PM EST
(account line hidden)
(account line hidden)
Role: Administrator
Project Name: bps-probe192-validate-project
------------------------------------------------------------
FAIL Step 1: PROJECT_VALIDATION
OK Step 2: MANIFEST_VALIDATION
OK Step 3: DEPLOY_FILE_VALIDATION
OK Step 4: CONFIGURATION_VALIDATION
FAIL Step 5: CUSTOM_OBJECT_VALIDATION
FAIL Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bpsv_vapi10sl (suitelet)
OK Step 7: FILE_VALIDATION
OK Step 8: FOLDER_VALIDATION
OK Step 9: TRANSLATION_IMPORT_VALIDATION
OK Step 10: TRANSLATION_REFERENCE_VALIDATION
OK Step 11: PREFERENCE_VALIDATION
OK Step 12: FLAG_VALIDATION
OK Step 13: CIRCULAR_DEPENDENCY_VALIDATION

Issues by file:
1. ~/Objects/customscript_bpsv_vapi10sl.xml (1 error(s), 1 warning(s))
  - ERROR: The object field defaultfunction is missing.
  - WARNING: The project contains SuiteScript 1.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible.
```

`v_custom_gl_21`:

```text
DEPLOY SUMMARY
Status: SUCCESS
Steps: 19/19 successful
Validation Results: 0 error(s), 0 warning(s)
SDF Errors: none
Timestamp: Dec 16, 2026, 3:32:40 PM EST
(account line hidden)
(account line hidden)
Role: Administrator
Project Name: bps-probe192-validate-project
------------------------------------------------------------
OK Step 1: PROJECT_VALIDATION
OK Step 2: MANIFEST_VALIDATION
OK Step 3: DEPLOY_FILE_VALIDATION
OK Step 4: CONFIGURATION_VALIDATION
OK Step 5: CUSTOM_OBJECT_VALIDATION
OK Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bpsv_cgl21 (customglplugin)
OK Step 7: FILE_VALIDATION
OK Step 8: FOLDER_VALIDATION
OK Step 9: TRANSLATION_IMPORT_VALIDATION
OK Step 10: TRANSLATION_REFERENCE_VALIDATION
OK Step 11: PREFERENCE_VALIDATION
OK Step 12: FLAG_VALIDATION
OK Step 13: ACP_SPECIFIC_VALIDATION
OK Step 14: PROJECT_ACCOUNT_VALIDATION
OK Step 15: ACCOUNT_SETTINGS_VALIDATION
OK Step 16: CUSTOM_OBJECT_ACCOUNT_VALIDATION
OK Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bpsv_cgl21 (customglplugin)
OK Step 18: BEGIN_DEPLOYMENT --- bps-probe192-validate-project
OK Step 19: CUSTOM_OBJECT_CREATION --- customscript_bpsv_cgl21 (customglplugin)
```

What else was observed:

- `v_tagname_napiversion_upper`: the script record has `apiversion` `2.1`. Called over HTTP in the browser, the Suitelet ran.
- `v_tagname_nscripttype_lower`: the script record's type is `SCRIPTLET` (a Suitelet). Called over HTTP, it ran.
- `v_custom_gl_21`: the script record has `apiversion` `2.1` and `scripttype` `CUSTOMGLLINES`. The plug-in was not run against a transaction.
- `v_api_1_0_sl`: the file itself uploaded (as part of the `control_21_sl` deploy, which uploads every file in the folder) with no error. No script record was created, because the object failed validation.
- `v_spa_client`: SDF validation of the `<singlepageapp>` object failed with a `NullPointerException` before reading the file. The CLI has no template for the object, so the object shape is probably wrong; the file was never judged.

## Explanation

**Tag names are read without regard to case.** `@NAPIVersion 2.1` was read as `@NApiVersion 2.1`: the file uses an arrow function, which a 2.0 file rejects ("SuiteScript 2.0 entry point scripts must implement one script type function", seen for an arrow function in a 2.0 file in the same batch), and the record says 2.1. `@nscripttype Suitelet` was read as `@NScriptType Suitelet`. Both were created and ran.

**The `@NScriptType` value failure was the description, not the case (corrected).** `v_tagvalue_scripttype_lower` failed validation ("must be set to one of the following values: suitelet"). Its description names `@NScriptType` before the real tag, and SDF reads the first `@NScriptType` in the block, even mid-sentence, so it saw the value `value.`, not `suitelet`. With clean files, `suitelet`, `Suitelet` and `SUITELET` all pass, as Oracle's "SuiteScript 2.1 Anatomy of a Script" page says ("The value isn't case sensitive"): see [nscripttype-value-case](nscripttype-value-case.md) (C-041).

**`@NApiVersion 1.0` is read as SuiteScript 1.0, not rejected as invalid.** SDF did not raise INVALID_API_VERSION (Oracle's "Entry Point Script Validation Error Reference" says it is raised on upload for any value other than 2.0, 2.1, 2.x and 2.X); the file uploaded, and SDF validated the object as a SuiteScript 1.0 Suitelet, asking for 1.0's `defaultfunction` field and warning about SuiteScript 1.0 files. The upgrade skill's reading of 1.0 as "CONFIRMED SS1.0" holds (C-034).

**A 2.1 Custom GL Lines plug-in is accepted.** Oracle's "Available Core Plug-ins" table lists Custom GL Lines as SuiteScript 1.0 only; SDF created a 2.1 plug-in implementation, so the JSDoc tags page, which lists `CustomGLPlugin` as a 2.1 value, is right about acceptance (C-033). The plug-in was not run. Email Capture, tested later, is rejected as an unsupported 2.1 script type ([nscripttype-value-case](nscripttype-value-case.md)).

**`SpaClientScript` is still open (C-022).** The run never reached the file.

## Decision

- Tag names stay matched without regard to case in every rule that reads them (`findTag` in `src/lib/tags.ts`), now as a verified fact rather than a guess.
- `@NScriptType` values: `requireScriptType` accepts any case (spec #192, user story 65), which the corrected C-041 result supports, and reports a second `@NScriptType` in the same block, since SDF reads only the first ([nscripttype-value-case](nscripttype-value-case.md)).
- C-034: `requireApiVersion` keeps accepting 1.0 and `noOldApiVersion` keeps reporting it as `warn`.
- C-033: `requireScriptType` keeps accepting `CustomGLPlugin`; it no longer accepts `EmailCapturePlugin`, which NetSuite rejects for 2.1 ([nscripttype-value-case](nscripttype-value-case.md)).
- C-022 stays unverified: `requireScriptType` keeps reporting `SpaClientScript` as invalid until an SPA deploy with the right object shape (or a SuiteApp project) settles it. Later: [spa-client-script-type](spa-client-script-type.md) verified C-022; `SpaClientScript` is not a valid value.
