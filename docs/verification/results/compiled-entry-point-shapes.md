# Which compiled TypeScript entry-point shapes and nested `define` calls NetSuite accepts

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; not changed)
- **Date:** 2026-12-21
- **Method:** hand check by an agent with the maintainer's authorization (ADR 0015), not a runner probe: SuiteCloud `project:deploy` of a disposable SDF project with the existing `suitescript-verify` auth id, one Suitelet object at a time (deployment status Testing); each Suitelet whose record was created opened once with a same-origin `fetch` in the logged-in browser session (q3b also by URL); everything deleted afterwards (see Cleanup)
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#271](https://github.com/nemchik/biome-plugin-suitescript/issues/271)

#271 proposes that the `define`-only `minimal` rules read ES-module sources, with runtime exports as the entry points. It left three platform questions: is an entry point misnamed in the `exports` shape refused, as a misnamed returned one is ([unrunnable-entry-scripts](unrunnable-entry-scripts.md), seventh round); what does NetSuite do with `export default { onRequest }`; and is a `define` nested in another refused? [unrunnable-entry-scripts](unrunnable-entry-scripts.md) (fourth round) already showed NetSuite reads entry points set on `exports`, and [library-load-define-shapes](library-load-define-shapes.md) that a file's first `define` is the one that counts.

## Test

Every file is in `/SuiteScripts/bps271/` with its own Suitelet object, deployed alone. The TypeScript cases were compiled, not written by hand: swc 1.16.31 (`module.type: "amd"`, `noInterop: true`, target es2024, the settings of a working SDF project), and for `export default`, also tsc 5.9.3 (`--module amd`, target es2022). tsc 7 cannot emit AMD (`error TS5108: Option 'module=AMD' has been removed.`), so 5.9.3 is the newest tsc that can. tsc 5.9.3 dropped the tag block, which sat directly above the first `import`; it was put back by hand above its output.

The TypeScript sources: the control

```ts
/**
 * Hand check 271, case q1 control.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from "N/runtime";

export function onRequest(context: { response: { write(s: string): void } }) {
    context.response.write(
        JSON.stringify({
            file: "q1ctl",
            engine: typeof Promise,
            script: runtime.getCurrentScript().id,
        }),
    );
}
```

the same with `export function handleRequest` (q1 misnamed), and with `function onRequest` (not exported) followed by `export default { onRequest };` (q2).

**q1, control (swc), `bps271_q1c.js`:**

```js
/**
 * Hand check 271, case q1 control.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */ define(["require", "exports", "N/runtime"], function (
    require,
    exports,
    _runtime,
) {
    "use strict";
    Object.defineProperty(exports, "onRequest", {
        enumerable: true,
        get: function () {
            return onRequest;
        },
    });
    function onRequest(context) {
        context.response.write(
            JSON.stringify({
                file: "q1ctl",
                engine: typeof Promise,
                script: _runtime.getCurrentScript().id,
            }),
        );
    }
});
```

**q1, entry point misnamed in the `exports` shape (swc), `bps271_q1b.js`:**

```js
/**
 * Hand check 271, case q1 misnamed.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */ define(["require", "exports", "N/runtime"], function (
    require,
    exports,
    _runtime,
) {
    "use strict";
    Object.defineProperty(exports, "handleRequest", {
        enumerable: true,
        get: function () {
            return handleRequest;
        },
    });
    function handleRequest(context) {
        context.response.write(
            JSON.stringify({
                file: "q1bad",
                engine: typeof Promise,
                script: _runtime.getCurrentScript().id,
            }),
        );
    }
});
```

**q2, `export default { onRequest }` (swc), `bps271_q2s.js`:**

```js
/**
 * Hand check 271, case q2.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */ define(["require", "exports", "N/runtime"], function (
    require,
    exports,
    _runtime,
) {
    "use strict";
    Object.defineProperty(exports, "default", {
        enumerable: true,
        get: function () {
            return _default;
        },
    });
    function onRequest(context) {
        context.response.write(
            JSON.stringify({
                file: "q2",
                engine: typeof Promise,
                script: _runtime.getCurrentScript().id,
            }),
        );
    }
    const _default = {
        onRequest,
    };
});
```

**q2, `export default { onRequest }` (tsc 5.9.3), `bps271_q2t.js`:**

```js
/**
 * Hand check 271, case q2 tsc.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["require", "exports", "N/runtime"], function (
    require,
    exports,
    runtime,
) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function onRequest(context) {
        context.response.write(
            JSON.stringify({
                file: "q2",
                engine: typeof Promise,
                script: runtime.getCurrentScript().id,
            }),
        );
    }
    exports.default = { onRequest };
});
```

**q3, control, `bps271_q3c.js`:**

```js
/**
 * Hand check 271, case q3 control.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
    const onRequest = (context) => {
        context.response.write(
            JSON.stringify({
                file: "q3c",
                engine: typeof Promise,
                script: runtime.getCurrentScript().id,
            }),
        );
    };
    return { onRequest };
});
```

**q3, the entry point returned only by a `define` nested in the outer one, `bps271_q3a.js`:**

```js
/**
 * Hand check 271, case q3 nested.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
    define(["N/runtime"], (runtime) => {
        const onRequest = (context) => {
            context.response.write(
                JSON.stringify({
                    file: "q3a",
                    engine: typeof Promise,
                    script: runtime.getCurrentScript().id,
                }),
            );
        };
        return { onRequest };
    });
});
```

**q3, a nested `define` in a factory that returns the entry point, `bps271_q3b.js`:**

```js
/**
 * Hand check 271, case q3 nested and returned.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
    define([], () => ({ other: 1 }));
    const onRequest = (context) => {
        context.response.write(
            JSON.stringify({
                file: "q3b",
                engine: typeof Promise,
                script: runtime.getCurrentScript().id,
            }),
        );
    };
    return { onRequest };
});
```

Each object:

```xml
<suitelet scriptid="customscript_bps271_<case>">
  <name>bps271 <case></name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/bps271/bps271_<case>.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bps271_<case>">
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <status>TESTING</status>
      <title>bps271 <case></title>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

## Results

SDF deploys (`project:deploy`, one object each). Every file uploaded (FILE_UPLOAD succeeded in every deploy). Read back with SuiteQL, each created script record has `apiversion` 2.1 and type `SCRIPTLET`.

| Case                                              | Script record | Deployment | Detail                                                                                                                                     |
| ------------------------------------------------- | ------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| q1 control (swc, `exports.onRequest`)             | created       | created    | ran: `{"file":"q1ctl","engine":"function","script":"customscript_bps271_q1c"}`                                                             |
| q1 misnamed (swc, `exports.handleRequest`)        | refused       |            | SuiteScript 2.1 entry point scripts must implement one script type function.                                                               |
| q2 swc (`exports.default` getter)                 | refused       |            | SuiteScript 2.1 entry point scripts must implement one script type function.                                                               |
| q2 tsc (`__esModule`, `exports.default =`)        | refused       |            | SuiteScript 2.1 entry point scripts must implement one script type function.                                                               |
| q3 control                                        | created       | created    | ran: `{"file":"q3c","engine":"function","script":"customscript_bps271_q3c"}`                                                               |
| q3 entry point only in the nested `define`        | refused       |            | SuiteScript 2.1 entry point scripts must implement one script type function.                                                               |
| q3 nested `define`, outer returns the entry point | created       | created    | failed on every run (2 of 2): HTTP 500, a page titled "Notice" reading `Error: Mismatched anonymous define() module: () => ({ other: 1 })` |

Raw output of the q2 swc deploy (the other refused cases differ only in the object and file names; SDF's check marks are shown as `[ok]` and its crosses as `[x]`; the account lines are left out):

```
DEPLOY SUMMARY
Status: FAILED
Steps: 19/21 successful
Validation Results: 0 error(s), 0 warning(s)
SDF Errors: present
Role: Administrator
Project Name: bps-hc271
------------------------------------------------------------
[ok] Step 1: PROJECT_VALIDATION
[ok] Step 2: MANIFEST_VALIDATION
[ok] Step 3: DEPLOY_FILE_VALIDATION
[ok] Step 4: CONFIGURATION_VALIDATION
[ok] Step 5: CUSTOM_OBJECT_VALIDATION
[ok] Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bps271_q2s (suitelet)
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
[ok] Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bps271_q2s (suitelet)
[x] Step 18: BEGIN_DEPLOYMENT --- bps-hc271
[ok] Step 19: FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/bps271/bps271_q2s.js
[x] Step 20: CUSTOM_OBJECT_CREATION --- customscript_bps271_q2s (suitelet)
[ok] Step 21: CIRCULAR_DEPENDENCY_VALIDATION
ERROR: An error occurred during custom object creation.
Details: SuiteScript 2.1 entry point scripts must implement one script type function.
File: ~/Objects/customscript_bps271_q2s.xml
Object: customscript_bps271_q2s (suitelet)
```

## Explanation

**Entry points on `exports`.** NetSuite reads an entry script's entry points from `exports` (q1 control, and the fourth round of [unrunnable-entry-scripts](unrunnable-entry-scripts.md)), so a misnamed one there is refused at script record creation exactly like a misnamed returned one (that page's seventh round): NetSuite finds no Suitelet function. The file itself uploads.

**`export default`.** Both compilers put the default export on `exports.default`, swc as a getter and tsc as a plain property next to `__esModule: true`. NetSuite does not unwrap it in either form: it sees an object whose only member is `default`, finds no script type function, and refuses the record. So `export default { onRequest }` is unrunnable as an entry script, in swc's and in tsc's AMD shape. ES-module syntax uploaded raw was not tested here. [unrunnable-entry-scripts](unrunnable-entry-scripts.md) (the ES module case) shows `import` and `export` refused in a 2.0 file; for a 2.1 file that is unverified.

**Shapes inferred, not deployed.** `export default function onRequest` (compiled to `exports.default`) and a file with no runtime exports (compiled to a `define` that sets nothing on `exports`) were not deployed. They are inferred from q1 misnamed and q2: the mechanism is the same, an `exports` object with no script type function, which NetSuite refuses at record creation. `requireEntryPoint` reports both (`test/fixtures/esm-export-default-function.ts`, `esm-no-exports.js`).

**Nested `define`.** When the only entry point is returned by a `define` inside the outer `define`'s factory, NetSuite uses what the outer factory returns (nothing) and refuses the record. A nested `define` in a factory that itself returns the entry point does not stop the record being created, but the Suitelet fails every time it runs: when NetSuite loads the file for a request, its RequireJS loader meets an anonymous `define` that is not the file's own and throws `Mismatched anonymous define() module`, before `onRequest` runs. So record creation evaluates the factory with a loader that ignores the inner call, and the request loader does not. Either way the file is unrunnable: refused at record creation when the inner `define` holds the only entry point, failed at every run when the outer one does. A nested `define` inside a function that runs only later (in an entry point) was not tested.

## Decision

Made in #271 (option 2: the `minimal` rules read ES-module sources; ADR 0017 rejected linting the build output):

- An ES-module source's runtime exports, which the build sets on `exports`, are what NetSuite reads as entry points. `requireEntryPoint` reports an ES module that declares a verified `@NScriptType` and exports none of that type's entry points by name, as it reports a `define` that returns none (`src/lib/entry-point-findings.ts`). A module whose export names cannot all be read (`export *` from another module, TypeScript's `export =`) is not reported.
- `export default` does not provide an entry point: `default` is read as an export name like any other, and it is no entry point's name, so `export default { onRequest }` alone is reported.
- A `define` nested in another, when only the inner one returns the entry point, was already reported by `requireEntryPoint`: the outer `define` is the file's first and returns nothing (pinned by `test/fixtures/minimal-nested-define-inner-entry.js`). A nested `define` beside a returned entry point makes the file unrunnable too (every run fails), and #288 reports it in `minimal` (below); #271 left it to `noMultipleDefine` in `recommended`, since moving it was a split of that rule, outside #271. A nested `define` inside a function that runs only later was not tested.
- Updated in #288: `noNestedDefineInScript`, split from `noMultipleDefine`, reports in `minimal` the q3b shape: `define([], factory)`, with an empty dependency array as in q3b, written as a statement directly in the factory of a server script's first `define`, a top-level statement, and every server script type, since a failure while loading verified for one counts for all of them (ADR 0016). Inferred from q3b, not tested: a factory written as a `function` as well as an arrow (the same call), and earlier statements in the factory that cannot return or throw (q3b's inner `define` was the first statement); after one that can, the inner `define` may not run, so it stays with `noMultipleDefine`. An inner `define` with a non-empty dependency array was not tried: it stays with `noMultipleDefine` until a hand check shows it fails the same way (`test/fixtures/noNestedDefineInScript-user-event.js`). `test/fixtures/minimal-nested-define-outer-entry.js` now pins that q3b is reported. When `requireEntryPoint` reports the first `define` (it returns none of its declared type's entry points), `noMultipleDefine` keeps the inner `define`, so `minimal` reports the file once. Every other shape not tried stays with `noMultipleDefine`: a client script, a script with no `@NScriptType`, a library, a `define` inside a function or an `if` or after a statement that can return or throw, a named `define`, and a `define` in a source its build wraps in a `define` of its own (an ES module, or TypeScript's `import x = require(...)`). A call to a `define` the file declares itself (a parameter, function or variable) is no AMD `define`, and neither rule reports it; an ambient TypeScript declaration (`declare ...`) or a file-level `var define;` with no initializer names the global, so the call still counts.

## Cleanup

The deploys created 7 files in a new folder `/SuiteScripts/bps271/`, 3 Suitelet script records (q1 control, q3 control, q3 nested and returned) and their 3 deployments; the refused cases created no record. All were deleted from the browser session by posting each record's edit form with `delete=Delete` (deployments, script records, then the folder) or `delete_media=Delete` (files), after checking that each fetched form named the expected script id or file name. SuiteQL counts afterwards for script records, deployments, files and folders with the `bps271` prefix: 0, 0, 0, 0. The execution log entries remain. No setting was changed.
