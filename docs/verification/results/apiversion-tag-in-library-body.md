# Where NetSuite reads `@NApiVersion` in a library, and what an in-body tag does

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: three Suitelet script records (tagged 2.1, 2.0 and 2.x) and 19 libraries created with SuiteCloud `project:validate` and `project:deploy` in a throwaway SDF project, each Suitelet opened with a same-origin `fetch` in the logged-in browser session; eight more files uploaded through the File Cabinet's New File page; everything deleted afterwards
- **Script type:** Suitelet (entry), custom modules (libraries)
- **Contradictions settled:** none
- **Issue:** [#237](https://github.com/nemchik/biome-plugin-suitescript/issues/237) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192))

A legacy codebase dry run (#237) met libraries with no header comment whose only `@NApiVersion` tag sits in a JSDoc block inside the `define` callback. The question: does NetSuite read a tag there, and does it change which engine runs the library? [engine-untagged](engine-untagged.md), [engine-tagged-2-0](engine-tagged-2-0.md) and [engine-module-under-2-0-entry](engine-module-under-2-0-entry.md) showed that a library runs on its entry script's engine when the tag is in the header; this page moves the tag.

## Test

Each Suitelet loads every library with a dynamic `require` and writes which engine ran it, at load and at call. The 2.1 Suitelet (the 2.0 and 2.x ones differ only in the tag):

```js
/**
 * Hand check: which engine runs libraries whose version tag sits in the define body.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["require"], function (req) {
    function engine() {
        return {
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
            intl: typeof Intl,
        };
    }
    var LIBS = [
        "bps4_lib_body_jsdoc",
        "bps4_lib_body_block",
        "bps4_lib_body_es6",
        "bps4_lib_head",
        "bps4_lib_head_es6",
        "bps4_lib_none",
        "bps4_lib_none_es6",
        "bps4_lib_body_bad",
        "bps4_lib_head_bad",
        "bps4_lib_line_bad",
        "bps4_lib_str_bad",
        "bps4_lib_body_21",
        "bps4_lib_body_20",
        "bps4_lib_body_two",
        "bps4_lib_body_deep",
        "bps4_lib_mixed",
        "bps4_lib_after",
        "bps4_lib_block_bad",
        "bps4_lib_block_bad2",
    ];
    function onRequest(context) {
        var out = { entry: engine() };
        for (var i = 0; i < LIBS.length; i++) {
            (function (name) {
                try {
                    req(
                        ["./" + name],
                        function (m) {
                            try {
                                out[name] = {
                                    atLoad: m.atLoad,
                                    atCall: m.atCall(),
                                };
                            } catch (e) {
                                out[name] =
                                    "CALL THROWS: " + e.name + ": " + e.message;
                            }
                        },
                        function (err) {
                            out[name] =
                                "ERRBACK: " +
                                (err && err.name + ": " + err.message);
                        },
                    );
                    if (!out[name])
                        out[name] = "callback not called synchronously";
                } catch (e) {
                    out[name] = "THROWS: " + e.name + ": " + e.message;
                }
            })(LIBS[i]);
        }
        context.response.write(JSON.stringify(out));
    }
    return { onRequest: onRequest };
});
```

The library under test, `bps4_lib_body_jsdoc` (no header comment; its only tag is in the body):

```js
// Generic library, no header comment. Its only version tag is a JSDoc block inside the define callback.
define([], function () {
    /**
     * Library helpers.
     * @NApiVersion 2.x
     */
    function engine() {
        return {
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
            intl: typeof Intl,
        };
    }
    var atLoad = engine();
    return { atLoad: atLoad, atCall: engine };
});
```

The other libraries are the same body with the tag moved or changed:

| Library                   | Version tag                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| `body_es6`                | in-body JSDoc `2.x`; ES2015+ body (arrow functions, `const`, a class, spread, a template literal) |
| `body_block`              | in-body plain block comment `/* @NApiVersion 2.x */`                                              |
| `body_21`, `body_20`      | in-body JSDoc `2.1`, `2.0`                                                                        |
| `body_two`                | two in-body JSDoc blocks, `2.x` then `2.1`                                                        |
| `mixed`                   | header JSDoc `2.1` and in-body JSDoc `2.x`                                                        |
| `head`, `head_es6`        | header JSDoc `2.x` (controls), ES5 and ES2015+                                                    |
| `none`, `none_es6`        | no tag (controls), ES5 and ES2015+                                                                |
| `body_bad`                | in-body JSDoc `9.9` (an invalid value, to see whether the tag is read at all)                     |
| `head_bad`                | header JSDoc `9.9` (control)                                                                      |
| `body_deep`               | JSDoc `9.9` inside an inner function                                                              |
| `after`                   | JSDoc `9.9` after the `define` call                                                               |
| `block_bad`, `block_bad2` | plain block comment `9.9`, one line and multi-line                                                |
| `line_bad`                | line comment `// @NApiVersion 9.9`                                                                |
| `str_bad`                 | the string `"@NApiVersion 9.9"`                                                                   |

File Cabinet upload: eight libraries saved through the New File page (`ui_body_jsdoc`, `ui_body_bad`, `ui_head_bad`, `ui_block_bad`, `ui_after_bad`, `ui_body_es6`, `ui_head_es6`, and `ui_head20_es6`, which is tagged 2.0 in the header with an ES2015+ body). SDF: `project:validate` and `project:deploy` with both `9.9` libraries in the project.

## Results

GRAAL = `{"promise":"function","toSource":"undefined","intl":"object"}`, RHINO = `{"promise":"undefined","toSource":"function","intl":"undefined"}`; each library's values are at load / at call. INVALID = `THROWS: FAILED_TO_VALIDATE_SCRIPT_FILE: Failed to validate script file: Invalid JSDoc tag value; valid values are: @NApiVersion [2.X, 2.x, 2.0, 2.1]`.

```
sl21 200 entry GRAAL ; body_jsdoc GRAAL/GRAAL ; body_block GRAAL/GRAAL ; body_es6 GRAAL/GRAAL+template ok ; head GRAAL/GRAAL ; head_es6 GRAAL/GRAAL+template ok ; none GRAAL/GRAAL ; none_es6 GRAAL/GRAAL+template ok ; body_bad INVALID ; head_bad INVALID
sl20 200 entry RHINO ; body_jsdoc RHINO/RHINO ; body_block RHINO/RHINO ; body_es6 "THROWS: UNEXPECTED_ERROR: syntax error (/SuiteScripts/probe192d/bps4_lib_body_es6.js#2)" ; head RHINO/RHINO ; head_es6 "THROWS: UNEXPECTED_ERROR: syntax error (/SuiteScripts/probe192d/bps4_lib_head_es6.js#5)" ; none RHINO/RHINO ; none_es6 "THROWS: UNEXPECTED_ERROR: syntax error (/SuiteScripts/probe192d/bps4_lib_none_es6.js#2)" ; body_bad INVALID ; head_bad INVALID
sl2x 200 identical to sl20
Round 2, all three entries (engine = the entry's in every loading case):
line_bad loads ; str_bad loads ; body_21 loads ; body_20 loads ; body_two loads ; mixed loads ; body_deep INVALID ; after INVALID
Round 3, all three entries: block_bad loads ; block_bad2 loads
```

The `require` callbacks ran synchronously; the errbacks never fired (errors were thrown out of `require`).

File Cabinet New File page:

```
ui_body_jsdoc  (in-body JSDoc 2.x, ES5)          -> saved
ui_body_bad    (in-body JSDoc 9.9)               -> NOT saved: "Notice Failed to validate script file: Invalid JSDoc tag value; valid values are: @NApiVersion [2.X, 2.x, 2.0, 2.1]"
ui_head_bad    (header JSDoc 9.9, control)       -> NOT saved: same notice
ui_block_bad   (in-body plain /* @NApiVersion 9.9 */) -> saved
ui_after_bad   (JSDoc 9.9 after the define call) -> NOT saved: same notice
ui_body_es6    (in-body JSDoc 2.x, ES2015+)      -> saved
ui_head_es6    (header 2.x, ES2015+)             -> saved
ui_head20_es6  (header 2.0, ES2015+)             -> saved
```

SDF, with both `9.9` libraries in the project:

```
VALIDATE SUMMARY
Status: SUCCESS
Validation Results: 0 error(s), 2 warning(s)
  - WARNING: The project contains SuiteScript 2.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible.
  (the same warning for the 2.0 and the 2.x Suitelet)
```

`project:deploy` succeeded the same way and uploaded every file.

## Explanation

- **The entry script decides the engine.** Every library that loaded ran on its entry script's engine, at load and at call: Graal under the 2.1 Suitelet, Rhino under the 2.0 and 2.x Suitelets (2.x runs as 2.0 under this account's preference). Wherever the library's tag sat, and whatever it said (`2.x`, `2.0`, `2.1`, two blocks, a header that disagrees with the body), it did not change that.
- **An in-body `2.x` gives no protection and does no harm.** The ES2015+ library with an in-body `2.x` loads and runs under the 2.1 entry and fails with a syntax error under the 2.0 and 2.x entries, exactly like the header-tagged and the untagged controls.
- **NetSuite reads the tag in any JSDoc block, only to validate its value.** An invalid value in a JSDoc block (`/** ... */`) anywhere in the file, in the header, in the `define` body, nested in an inner function or after the `define` call, makes the library fail to load (`FAILED_TO_VALIDATE_SCRIPT_FILE`) under every entry, and makes a File Cabinet upload fail. Plain block comments, line comments and strings are not read.
- **The File Cabinet does not check syntax against the version**: a header 2.0 file with ES2015+ syntax saved.
- **SDF does not check `@NApiVersion` on library files**: both invalid libraries validated and deployed, so the bad value surfaced only at load. [sdf-validate-tags](sdf-validate-tags.md) found the same for `@NScriptType`.

Not tested: an entry script with its tag in the body, script types other than Suitelets as the entry, client scripts (the browser loader may differ), the account preference set to 2.1, other tags (`@NScriptType`) in the body, and the Upload Script File path for a library.

## Decision

A library's in-body tag changes nothing at run time except that NetSuite validates its value. The plugin's tag rules (`src/lib/tags.ts`) read the first tag in any block comment in the file, so they already see an in-body JSDoc tag; they also read a plain `/* ... */` comment, which NetSuite ignores. Later (maintainer, 2026-12-16) they were changed to read only JSDoc blocks, as NetSuite does, so a tag in a plain block comment counts as missing.

Maintainer decision (2026-12-16): for a library module (no `@NScriptType`, no entry points) tagged 2.0 or 2.x, `noOldApiVersion` and `noModernSyntaxInSuiteScript20` keep reporting, with a message that says the library's tag does not choose its engine, the entry script that loads it does, and that the code fails under any 2.0 entry script, so tag it 2.1. Entry scripts keep their messages: their tag sets the script record's version ([script-record-api-version](script-record-api-version.md)). `requireApiVersion` also reports a second `@NApiVersion` in a block, libraries included, since NetSuite validates a library's tag. The two lessons this check taught (the File Cabinet New File page's folder field, and where `require` is available in the UI) are in [automation.md](../automation.md).
