# ES2015+ syntax in a 2.0 or 2.x entry script: upload, script record, deploy and run

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked, so 2.0 and 2.x run on Rhino and 2.1 on Graal)
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: Suitelet and RESTlet entry files uploaded through the File Cabinet's New File page and by SuiteCloud `project:deploy` in a throwaway SDF project, script records created through Scripts > New ("Create Script Record") and by `project:deploy`, `project:validate` run with and without `--server`, each deployed Suitelet opened with a same-origin `fetch` in the logged-in browser session, and record versions read with SuiteQL (`script.apiversion`); everything deleted afterwards
- **Script type:** Suitelet, RESTlet
- **Contradictions settled:** C-026
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

`noModernSyntaxInSuiteScript20` said a 2.0 or 2.x file with ES2015+ syntax "fails to upload", from Oracle's "Enabling SuiteScript 2.1 at the Account Level" (section_157960966997): "scripts annotated with @NApiVersion 2.x or 2.0 still use SuiteScript 2.0 syntax rules when uploaded. Consequently, a script that contains syntax supported only in SuiteScript 2.1 returns a syntax error." (D-15 in [the 2.0 vs 2.1 research page](../../research/suitescript-2-0-vs-2-1.md)). The questions: at which step does such a file fail, and does Rhino accept `const` (C-026: the upgrade skill's conversion guide says 2.0 has no `const`; Oracle's "Reassignment of const Variables" page runs `const` in a 2.0 script)?

## Test

Each file is a Suitelet (one RESTlet) whose `onRequest` holds the syntax under test on one line and writes which file ran, its tag, the engine and a result:

```js
/**
 * Hand check: modern syntax in an entry script.
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define([], function () {
    function onRequest(context) {
        const f = (x) => x + 1;
        let l = 2;
        const t = `t${l}`;
        class K {
            m() {
                return 5;
            }
        }
        const { a } = { a: 6 };
        context.response.write(
            JSON.stringify({
                file: "bps6_c20",
                tag: "2.0",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
                intl: typeof Intl,
                result: String([f(1), l, t, new K().m(), a].join(",")),
            }),
        );
    }
    return { onRequest: onRequest };
});
```

The files, by the line under test:

- All features (arrow function, `let`, `const`, template literal, class, destructuring), tagged 2.0, 2.x and 2.1, and a 2.0 RESTlet with the same line.
- One feature each, tagged 2.0: arrow function, `let`, `const` (`const v = 3;`), template literal, class, destructuring.
- An ES5 control, tagged 2.0 (`var v = 7;`).
- `const` block scope, tagged 2.0 and 2.x: `const c = 1; if (true) { const d = 2; } var r = typeof d;`
- `const` reassignment, tagged 2.0 and 2.x: `const c = 1; var err = "none"; try { c = 2; } catch (e) { err = String(e); }`
- `const` and `let`, tagged 2.0 and 2.x: `const c = 1; let l = 2;`

The steps:

1. Upload the all-features files (2.0, 2.x, 2.1), the `const` block-scope files and the `const`/`let` files through the File Cabinet's New File page.
2. Create a script record from each through Customization > Scripting > Scripts > New ("Create Script Record").
3. Run `project:validate` (with and without `--server`) and `project:deploy` on an SDF project with every file and a Suitelet or RESTlet object for each.
4. Run each deployed Suitelet.
5. Replace the file of a 2.0 record (the `const` block-scope file) with an arrow-function version through the File Cabinet (file Edit > Select File > Save); and, by an SDF deploy that lists only files, replace the ES5 control's file with `var g = (x) => x + 7; var v = g(0);`, then run it.

## Results

GRAAL = `promise function, toSource undefined, intl object`; RHINO = `promise undefined, toSource function, intl undefined`.

What each step showed. Steps 1, 2 and 5 are browser pages, recorded by hand (the messages are quoted as the page showed them); steps 3 and 4 have raw output below.

1. File Cabinet upload: every file saved, 2.0 and 2.x with all features included. No notice.
2. Create Script Record:
    - 2.0 and 2.x, all features: an error before the record form opens: `Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"UNEXPECTED_ERROR","message":"syntax error (SS_SCRIPT_FOR_METADATA#8)","stack":[]}`
    - 2.0 and 2.x, `const` and `let`: `Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"UNEXPECTED_ERROR","message":"missing ; before statement (SS_SCRIPT_FOR_METADATA#8)","stack":[]}`
    - 2.0, `const` only (block scope): the record form opened with API Version 2.0 and saved.
    - 2.x, `const` only: the record form opened with API Version 2.0. 2.1, all features: API Version 2.1.
3. `project:validate` passed with 9 warnings, one per 2.0 or 2.x object (the CLI also printed 'The "--server" option has no effect. Project validation is always performed on the server.'). `project:deploy`, one object at a time: FILE_UPLOAD succeeded for every file, then object creation failed for 2.0 all features, 2.x all features, the 2.0 RESTlet, 2.0 arrow, `let`, template literal, class, destructuring, and `const` + `let` (2.0 and 2.x), each with "SuiteScript 2.0 entry point scripts must implement one script type function." (2.x files: "SuiteScript 2.x entry point scripts must implement one script type function."). Deployed: 2.1 all features, 2.0 `const`, the `const` block-scope and reassignment files (2.0 and 2.x), and the ES5 control. A failed deploy left its uploaded files in the File Cabinet, and a combined deploy stopped at the first failing object.
4. Runs: see the raw output. The 2.x records' SuiteQL `script.apiversion` is 2.0.
5. File Cabinet replace of a 2.0 record's file with arrow code: refused, with a page titled "Notice" reading "Syntax error: syntax error"; the file was unchanged and the record still ran. An SDF files-only deploy of arrow code over the ES5 control's file: SUCCESS, no warning, and the record stayed 2.0. Running it gave HTTP 500, a page titled "Notice (SuiteScript)": `{"type":"error.SuiteScriptModuleLoaderError","name":"UNEXPECTED_ERROR","message":"syntax error (/SuiteScripts/probe192f/bps6_e20.js#8)","stack":[]}`

Raw output of `project:validate --server` (excerpt, marked with `[...]`; the CLI log hides the account lines):

```
The "--server" option has no effect. Project validation is always performed on the server.
VALIDATE SUMMARY
Status: SUCCESS
Steps: 35/35 successful
Validation Results: 0 error(s), 9 warning(s)
SDF Errors: none
Timestamp: Dec 16, 2026, 11:14:30 PM EST
(account line hidden)
(account line hidden)
Role: Administrator
Project Name: bps-probe192f-hand6-project
------------------------------------------------------------
[steps 1 to 35, all passed]

Issues by file:
1. ~/Objects/customscript_bps6_c20.xml (0 error(s), 1 warning(s))
  - WARNING: The project contains SuiteScript 2.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible.
[the same warning for each of the other 8 objects]
```

Raw output of the `project:deploy` of the 2.0 arrow-function object, one of the failing ones (the others differ only in the object name and, for 2.x, the version in the message); SDF's check marks are shown as `[ok]` and its crosses as `[x]`:

```
DEPLOY SUMMARY
Status: FAILED
Steps: 18/20 successful
Validation Results: 0 error(s), 1 warning(s)
SDF Errors: present
Timestamp: Dec 16, 2026, 11:16:04 PM EST
(account line hidden)
(account line hidden)
Role: Administrator
Project Name: bps-probe192f-hand6-project
------------------------------------------------------------
[ok] Step 1: PROJECT_VALIDATION
[ok] Step 2: MANIFEST_VALIDATION
[ok] Step 3: DEPLOY_FILE_VALIDATION
[ok] Step 4: CONFIGURATION_VALIDATION
[ok] Step 5: CUSTOM_OBJECT_VALIDATION
[ok] Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bps6_f20_arrow (suitelet)
[ok] Step 7: FILE_VALIDATION
[ok] Step 8: FOLDER_VALIDATION
[ok] Step 9: TRANSLATION_IMPORT_VALIDATION
[ok] Step 10: TRANSLATION_REFERENCE_VALIDATION
[ok] Step 11: PREFERENCE_VALIDATION
[ok] Step 12: FLAG_VALIDATION
[ok] Step 13: ACP_SPECIFIC_VALIDATION
[ok] Step 14: PROJECT_ACCOUNT_VALIDATION
[ok] Step 15: ACCOUNT_SETTINGS_VALIDATION
[ok] Step 16: CUSTOM_OBJECT_ACCOUNT_VALIDATION
[ok] Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bps6_f20_arrow (suitelet)
[x] Step 18: BEGIN_DEPLOYMENT --- bps-probe192f-hand6-project
[x] Step 19: CUSTOM_OBJECT_CREATION --- customscript_bps6_f20_arrow (suitelet)
[ok] Step 20: CIRCULAR_DEPENDENCY_VALIDATION

Issues by file:
1. ~/Objects/customscript_bps6_f20_arrow.xml (0 error(s), 1 warning(s))
  - WARNING: The project contains SuiteScript 2.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible.
ERROR: An error occurred during custom object creation.
Details: SuiteScript 2.0 entry point scripts must implement one script type function.
File: ~/Objects/customscript_bps6_f20_arrow.xml
Object: customscript_bps6_f20_arrow (suitelet)
exit 1
```

Raw output of the runs (step 4), as the agent recorded each Suitelet's status and body:

```
Runtime, same-origin GET of each Suitelet deployment (records created by SDF), 2026-12-16:
c21 200 {"file":"bps6_c21","tag":"2.1","promise":"function","toSource":"undefined","intl":"object","result":"2,2,t2,5,6"}
f20_const 200 {"file":"bps6_f20_const","tag":"2.0","promise":"undefined","toSource":"function","intl":"undefined","result":"3"}
e20 200 {"file":"bps6_e20","tag":"2.0","promise":"undefined","toSource":"function","intl":"undefined","result":"7"}
kblock20 200 {"file":"bps6_kblock20","tag":"2.0","promise":"undefined","toSource":"function","intl":"undefined","result":"c=1,typeofDOutsideBlock=number"}
kreassign20 200 {"file":"bps6_kreassign20","tag":"2.0","promise":"undefined","toSource":"function","intl":"undefined","result":"c=1,err=none"}
kblock2x 200 result "c=1,typeofDOutsideBlock=number" toSource function (RHINO)
kreassign2x 200 result "c=1,err=none" toSource function (RHINO)
SuiteQL script.apiversion after SDF: c21 2.1; f20_const, e20, kblock20, kreassign20 2.0; kblock2x, kreassign2x 2.0 (2.x tag stored as "2.0").
Files left in File Cabinet by the FAILED deploys: bps6_c20, c2x, r20, f20_arrow/let/tmpl/class/destr, kl20, kl2x (17 bps6 files total present).
```

## Explanation

- **The file uploads; the script record is what fails.** Neither the File Cabinet nor SDF's file upload checks a new file's syntax against its tag. NetSuite parses the file under Rhino when it creates a script record from it (`SS_SCRIPT_FOR_METADATA`), and there a 2.0 or 2.x entry file with ES2015+ syntax fails: Create Script Record shows "Fail to evaluate script ... syntax error", and an SDF deploy fails at object creation. So "fails to upload" was imprecise; Oracle's "returns a syntax error" holds at record creation.
- **SDF's message is misleading.** `project:validate` passes, and `project:deploy` reports "SuiteScript 2.0 entry point scripts must implement one script type function." The real cause is the parse failure: the module cannot be evaluated, so no entry point is found.
- **A record already on the file can still be broken.** Replacing a 2.0 record's file through the File Cabinet is refused with "Syntax error", but an SDF deploy of files only replaces it with no warning, and the script then fails at run time with "syntax error".
- **C-026: Rhino accepts `const`, with non-standard meaning.** A 2.0 or 2.x file whose only ES2015+ syntax is `const` passes every step (upload, Create Script Record, SDF deploy, run). Its `const` is function-scoped (a `const` declared in a block is visible after it) and a reassignment is silently ignored (no error, the value is unchanged), which matches Oracle's const page. The upgrade skill's "not available in 2.0" is wrong for `const`. `let` is rejected wherever the file is parsed.
- A 2.x tag gives a record API version of 2.0 under this account's preference.

Not tested: script types other than Suitelets and one RESTlet (whose run was not reached), other ES2015+ syntax one by one (spread, default parameters, `for...of`, generators and so on), a UI file replace on a file no record uses, and the "2.x as 2.1" and "2.0 as 2.1" preferences (both since tested for record creation, which neither changes: [unrunnable-entry-scripts](unrunnable-entry-scripts.md), first and eighth rounds).

## Decision

D-15 is verified, with a different failure point: `noModernSyntaxInSuiteScript20` stays `error` in `recommended`, and its message, source comment, README text and the adoption guide now say NetSuite cannot create a script record from such a file, and that a script record already on it fails at run time, in place of "fails to upload". C-026 is verified: the rule still does not report a bare `const`, since it does not fail; its comment says why, and the 2.0 tag itself is reported by `noOldApiVersion`. The lessons (deleting files through the file edit form, the Chrome extension's output filter, reloading Scripts > New before each file) are in [automation.md](../automation.md).

Correction (2026-12-18, #257): the destructuring case here was `const { a } = { a: 6 }`, the shorthand form. A later hand check ([unrunnable-entry-scripts](unrunnable-entry-scripts.md), third round) found Rhino runs object destructuring written in full (`var { a: a } = o`, `({ a: a } = o)`) and refuses the shorthand `{ a }`. So the refusal recorded here is the shorthand's, not destructuring's; the rules report the shorthand and no longer report destructuring written in full.
