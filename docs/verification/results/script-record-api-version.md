# How a script record gets its API version, and when it changes

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked, so 2.0 runs on Rhino and 2.1 on Graal)
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: Suitelet and RESTlet script records created with SuiteCloud `project:deploy` in a throwaway SDF project and through the Scripts > New page, files replaced through the File Cabinet and SDF, records saved in the UI, each script opened with a same-origin `fetch` in the logged-in browser session and its record's version read with SuiteQL (`script.apiversion`); everything deleted afterwards
- **Script type:** Suitelet, RESTlet
- **Contradictions settled:** none
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

The questions: where does a script record's API version come from, does it follow the file when the file's `@NApiVersion` changes later, can the SDF object XML set it, and which one picks the engine, the record or the file? Oracle's "Creating a Script Record" (section_4489062315) says the fields "automatically filled in based on your script (API Version, Script File, Type, and Functions) are read-only and can't be changed". Oracle's SDF XML reference pages for `suitelet`, `restlet` and `scriptdeployment`, its "Suitelet Scripts as XML Definitions" and "RESTlet Scripts as XML Definitions" pages, and the SAFE guide's Suitelet and RESTlet object templates list no version field.

## Test

Each test file is an ES5 entry script that writes which file ran, the tag it carries now, and the engine (a RESTlet `get` returns the same string):

```js
/**
 * Hand check: which engine runs an entry script whose version tag changed after the record was created.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], function () {
    function onRequest(context) {
        context.response.write(
            JSON.stringify({
                file: "bps5_sdf_a",
                tag: "2.1",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
                intl: typeof Intl,
            }),
        );
    }
    return { onRequest: onRequest };
});
```

The object XML is minimal; one run added `<apiversion>2.0</apiversion>`:

```xml
<suitelet scriptid="customscript_bps5_sdf_a">
  <name>bps5_sdf_a</name>
  <apiversion>2.0</apiversion>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/probe192e/bps5_sdf_a.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bps5_sdf_a">
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <status>TESTING</status>
      <title>t</title>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

The steps, each followed by a SuiteQL read of every record's `apiversion` and a call to every script:

1. Create records by SDF from files tagged 2.0 and 2.1, and one from a 2.1 file through Scripts > New.
2. A record whose version disagrees with its file can exist (made by crafting the create URL; there is no UI control for it): two records at 2.0 on a 2.1-tagged file.
3. Change a file's tag (2.0 to 2.1 and back) and save only the file: through the File Cabinet (file Edit > Select File > Save), and by an SDF deploy that lists only files.
4. Change a file's tag and redeploy the whole SDF project, the XML unchanged.
5. Save a mismatched record in the UI (Edit, then Save with nothing changed); and set the edit form's hidden `apiversion` input to 2.0 on a matched record before Save.
6. Deploy an SDF object with no file change for a mismatched record; and upload, by SDF, a trivial change to a file that a mismatched record outside the project also uses.
7. Validate (`project:validate`, with and without `--server`) the XML with `<apiversion>`, `<scriptversion>`, `<napiversion>` or a made-up `<bogusfield>`, and deploy `<apiversion>2.0</apiversion>` on a 2.1-tagged Suitelet.

## Results

GRAAL = `"promise":"function","toSource":"undefined","intl":"object"`, RHINO = `"promise":"undefined","toSource":"function","intl":"undefined"`. "record" is the SuiteQL `apiversion`; "tag" is the file's current tag, from the script's own output.

```
1. Created by SDF: every record's version = its file's tag; 2.0 records ran RHINO, 2.1 records GRAAL.
   Scripts > New with a 2.1 file: the new-record form shows "API Version 2.1" as text (a hidden input, no control); saved record 2.1, ran GRAAL.
   Record view: "API Version" is plain text; in edit mode a label and a hidden input.
2. Mismatched records (record 2.0, file tag 2.1): ran
   {"file":"bps5_uic","tag":"2.1","promise":"undefined","toSource":"function","intl":"undefined"}  (RHINO)
3. File Cabinet replace, records untouched: ui_a 2.0 -> 2.1 (GRAAL), ui_b 2.1 -> 2.0 (RHINO), at once.
   SDF files-only deploy: fo_a 2.0 -> 2.1 (GRAAL), fo_b 2.1 -> 2.0 (RHINO), RESTlet rl 2.0 -> 2.1 (GRAAL).
4. SDF full redeploy, XML unchanged: sdf_a 2.0 -> 2.1 (GRAAL), sdf_b 2.1 -> 2.0 (RHINO). Unchanged files were not uploaded.
5. UI Edit + Save, nothing changed, of a mismatched record: 2.0 -> 2.1, RHINO -> GRAAL.
   Hidden apiversion input set to 2.0 before Save on a 2.1 record: saved, still 2.1.
6. SDF object deploy with no file upload, mismatched record: 2.0 -> 2.1, RHINO -> GRAAL.
   SDF upload of a trivial change to the file of a mismatched record not in the project: that record 2.0 -> 2.1, RHINO -> GRAAL.
7. Validate, each field on its own (local and --server): Status SUCCESS, 0 error(s), 1 warning(s):
   - WARNING: The apiversion object field is invalid or not supported and will be ignored.
   (the same wording for scriptversion, napiversion and bogusfield)
   Deploy <apiversion>2.0</apiversion> on a 2.1-tagged Suitelet: SUCCESS with the same warning; record stayed 2.1, ran GRAAL.
```

`object:import` of a deployed Suitelet exported no version field (name, description, isinactive, notify fields, scriptfile, scriptdeployments).

A first deploy attempt had a description line in each file's JSDoc block that mentioned `@NApiVersion` mid-sentence, above the real tag. SDF read that as the version and treated every file as SuiteScript 1.0:

```
Status: FAILED
  - ERROR: The object field defaultfunction is missing.
  - WARNING: The project contains SuiteScript 1.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible.
```

## Explanation

- **The record's version comes from the file.** On creation, by SDF or through Scripts > New, NetSuite reads the file's `@NApiVersion`; the UI offers no choice, as Oracle's page says.
- **It is re-detected on every save.** Saving the file (File Cabinet, or an SDF deploy of files only) re-detects every record that uses it, at once; so does a UI Edit + Save of the record, even with nothing changed, and any SDF deploy of the object, with or without a file change. A posted version is ignored on edit. There was no intermediate state in which the record kept an old version after a real file change.
- **The engine follows the record's stored version, not the file's tag.** A record stored at 2.0 on a 2.1-tagged file ran on Rhino until a later save re-detected it. Such a record can be made only by crafting the create URL here, and any later save fixes it; how often bundles, account copies or SuiteApp installs leave one is not tested.
- **The SDF XML cannot set or override the version.** No documented field holds it; `apiversion`, `scriptversion` and `napiversion` are only warned about as "invalid or not supported and will be ignored", like a made-up field, and a deployed `<apiversion>2.0</apiversion>` changed nothing.
- **SDF reads the first `@NApiVersion` in the block, even mid-sentence in a description**, the same trap [nscripttype-value-case](nscripttype-value-case.md) found for `@NScriptType`.

So changing a file's tag and saving the file is enough to change its script records' version and engine; no record edit or XML change is needed.

Not tested: script types other than Suitelets and a RESTlet (client scripts and plug-ins), a `2.x` tag, a mismatch made any way other than the crafted create URL, and the maintainer's other suggested triggers (a content-only change, a description change, a new deployment, a file reference change) one by one, which were not needed because a plain save already re-detects.

## Decision

Maintainer decisions (2026-12-16): entry scripts keep the `noOldApiVersion` and `noModernSyntaxInSuiteScript20` messages about their own tag, since that tag sets the record's version and so the engine; library modules get a message saying the entry script picks the engine ([apiversion-tag-in-library-body](apiversion-tag-in-library-body.md)). Because SDF reads the first `@NApiVersion` in a block, `requireApiVersion` reports a second one in the same block, as `requireScriptType` does for `@NScriptType`: `error` when the values differ, `warn` when it repeats the first. The lessons (keep `@NApiVersion` and `@NScriptType` out of JSDoc description lines, Git Bash path rewriting for `object:import`, replacing a File Cabinet file in the UI, deleting script records and files) are in [automation.md](../automation.md).
