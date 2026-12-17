# Is `recalc` a SuiteScript 2.1 client entry point?

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: three client script objects (deployed to Journal Entry, status Testing) deployed one at a time with SuiteCloud `project:deploy` in a throwaway SDF project. The planned run in the browser was not done (see Results). Everything was deleted afterwards (see Cleanup)
- **Script type:** ClientScript
- **Contradictions settled:** none
- **Issue:** [#216](https://github.com/nemchik/biome-plugin-suitescript/issues/216)

Oracle's upgrade skill (Tier 1), `references/script-type-changes.md`: "The `recalc` event type was **renamed** to `sublistChanged`; the function name in the return object must use the new name", and `SKILL.md`: "`recalc(type)` | `sublistChanged(context)` | ... **renamed**". The `entryPoints` rule (`src/lib/inference.ts`) reports a returned `recalc` in a client script: "is SuiteScript 1.0 and is never called; return it as 'sublistChanged'".

## Test

`bps8_recalc_only.js`, a client script whose only returned function is `recalc`:

```js
/**
 * Hand check for the renamed client entry point in src/lib/inference.ts (spec
 * #192, batch 8): returns recalc and nothing else: is it accepted as a client script at all?. Deployed to Journal Entry. Every call shows a
 * banner and a console line, and is kept in sessionStorage key bps8.
 * saveRecord, where present, returns false so no journal is ever saved.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/ui/message"], (message) => {
    const LABEL = "recalc-only";
    const note = (event, extra) => {
        const entry = {
            script: LABEL,
            event,
            ...extra,
            at: new Date().toISOString().slice(11, 23),
        };
        console.log(`bps8 ${JSON.stringify(entry)}`);
        try {
            const list = JSON.parse(
                window.sessionStorage.getItem("bps8") || "[]",
            );
            list.push(entry);
            window.sessionStorage.setItem("bps8", JSON.stringify(list));
        } catch (e) {
            console.log(`bps8 storage failed: ${e.name}: ${e.message}`);
        }
    };
    const banner = (text) => {
        try {
            message
                .create({
                    message: text,
                    title: `bps8 ${LABEL}`,
                    type: message.Type.INFORMATION,
                })
                .show({ duration: 20000 });
        } catch (e) {
            console.log(`bps8 banner failed: ${e.name}: ${e.message}`);
        }
    };

    const recalc = (context) => {
        const lines = context.currentRecord.getLineCount({
            sublistId: context.sublistId,
        });
        note("recalc", {
            sublistId: context.sublistId,
            operation: String(context.operation),
            lines,
        });
        banner(
            `recalc called: ${context.sublistId} ${context.operation} (${lines} lines)`,
        );
    };
    return { recalc };
});
```

`bps8_recalc.js` is the same body with `LABEL = "recalc"`, plus a `pageInit` that shows a banner and a `saveRecord` that returns `false`, returning `{ pageInit, recalc, saveRecord }`. The control `bps8_sublistchanged.js` is `bps8_recalc.js` with `recalc` renamed `sublistChanged`, returning `{ pageInit, saveRecord, sublistChanged }`.

## Results

- `customscript_bps8_sublistchanged` (pageInit, sublistChanged, saveRecord): SUCCESS, created.
- `customscript_bps8_recalc` (pageInit, recalc, saveRecord): SUCCESS, created.
- `customscript_bps8_recalc_only` (recalc only): FAILED at object creation, after the file upload:

```text
Status: FAILED
Steps: 19/21 successful
...
Step 19: FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/probe192h/bps8_recalc_only.js (succeeded)
Step 20: CUSTOM_OBJECT_CREATION --- customscript_bps8_recalc_only (clientscript) (failed)
...
ERROR: An error occurred during custom object creation.
Details: SuiteScript 2.1 entry point scripts must implement one script type function.
File: ~/Objects/customscript_bps8_recalc_only.xml
Object: customscript_bps8_recalc_only (clientscript)
```

The run on a new Journal Entry (add, edit and remove a line, to see whether `recalc` or `sublistChanged` is called) was not done: the Journal Entry page froze the browser automation, twice in this session.

## Explanation

NetSuite does not count `recalc` as a client script entry point: a 2.1 client script that returns only `recalc` cannot become a script record, with the same message as a script that returns no entry point. The file is not a parse failure in disguise ([es2015-syntax-in-2-0-entry](es2015-syntax-in-2-0-entry.md) shows that message can hide one): it is the same code as `bps8_recalc.js`, which deployed, minus `pageInit` and `saveRecord`. A `recalc` beside real entry points deploys, so nothing stops it at deploy time.

That `recalc` is never called at run time follows from it not being an entry point, but it was not observed: the runtime half of the check did not run. This agrees with the upgrade skill.

## Decision

Settled since: on a Quote, a returned `recalc` was never called while `sublistChanged` fired on every sublist change ([client-recalc-not-called](client-recalc-not-called.md)).

The `entryPoints` rule keeps reporting a returned `recalc` in a client script. Its source comment in `src/lib/inference.ts` now cites this page: verified that `recalc` is not a client entry point (a script returning only `recalc` is refused); that a returned `recalc` is never called at run time is not observed.

## Cleanup

Created: the client scripts `customscript_bps8_sublistchanged` and `customscript_bps8_recalc` on Journal Entry, with their deployments `customdeploy_bps8_sublistchanged` and `customdeploy_bps8_recalc` (status Testing); `customscript_bps8_recalc_only` was refused, so it has no record, but its file was uploaded. Files: `bps8_sublistchanged.js`, `bps8_recalc.js` and `bps8_recalc_only.js` in `/SuiteScripts/probe192h/`. No journal entry was opened or saved.

Removed: the deployments were deleted with `N/record`, then the script records, then the files and the `probe192h` folder. SuiteQL then counted what was left with the batch's names: scripts `customscript_bps8%`, deployments `customdeploy_bps8%`, custom record types `customrecord_bps8%`, files `bps8%` and folders `probe192h%`. Each count was 0 (re-run 2026-12-17). The account preference "Execute SuiteScript 2.0 Server Scripts as 2.1" was confirmed unchecked.
