# Is a returned `recalc` ever called in a SuiteScript 2.1 client script?

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: a client script deployed to Quote (Estimate, status Testing) with SuiteCloud `project:deploy` in a throwaway SDF project, then a new Quote opened in the browser and its item sublist changed from the console. The Quote was never saved, and everything was deleted afterwards (see Cleanup)
- **Script type:** ClientScript
- **Contradictions settled:** none
- **Issue:** [#216](https://github.com/nemchik/biome-plugin-suitescript/issues/216)

Oracle's upgrade skill (Tier 1), `references/script-type-changes.md`: "The `recalc` event type was **renamed** to `sublistChanged`; the function name in the return object must use the new name". The `entryPoints` rule (`src/lib/inference.ts`) reports a returned `recalc` in a client script: "is SuiteScript 1.0 and is never called". [client-recalc-entry-point](client-recalc-entry-point.md) showed that NetSuite does not count `recalc` as an entry point (a script returning only `recalc` is refused), but the run on a form could not be done then: the Journal Entry page froze the browser automation. This check runs it on a Quote, a transaction whose item sublist changes its total, the case where SuiteScript 1.0's `recalc` ran.

## Test

`bps9_recalc.js`, deployed to Estimate:

```js
/**
 * Hand check for the renamed client entry point in src/lib/inference.ts (spec
 * #192, batch 9): returns pageInit, recalc (the SuiteScript 1.0 name) and sublistChanged (the 2.x name, as a control). Deployed to Estimate. Every call shows a
 * banner and a console line, and is kept in sessionStorage key bps9.
 * saveRecord, where present, returns false so no estimate is ever saved.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/ui/message"], (message) => {
    const LABEL = "recalc+sublistChanged";
    const note = (event, extra) => {
        const entry = {
            script: LABEL,
            event,
            ...extra,
            at: new Date().toISOString().slice(11, 23),
        };
        console.log(`bps9 ${JSON.stringify(entry)}`);
        try {
            const list = JSON.parse(
                window.sessionStorage.getItem("bps9") || "[]",
            );
            list.push(entry);
            window.sessionStorage.setItem("bps9", JSON.stringify(list));
        } catch (e) {
            console.log(`bps9 storage failed: ${e.name}: ${e.message}`);
        }
    };
    const banner = (text) => {
        try {
            message
                .create({
                    message: text,
                    title: `bps9 ${LABEL}`,
                    type: message.Type.INFORMATION,
                })
                .show({ duration: 20000 });
        } catch (e) {
            console.log(`bps9 banner failed: ${e.name}: ${e.message}`);
        }
    };

    const pageInit = (context) => {
        note("pageInit", { mode: context.mode });
        banner(`pageInit ran (${context.mode})`);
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
    const sublistChanged = (context) => {
        const lines = context.currentRecord.getLineCount({
            sublistId: context.sublistId,
        });
        note("sublistChanged", {
            sublistId: context.sublistId,
            operation: String(context.operation),
            lines,
        });
        banner(
            `sublistChanged called: ${context.sublistId} ${context.operation} (${lines} lines)`,
        );
    };
    const saveRecord = () => {
        note("saveRecord", {});
        banner("saveRecord: save blocked by the hand check");
        return false;
    };
    return { pageInit, recalc, sublistChanged, saveRecord };
});
```

SDF object `customscript_bps9_recalc`, deployment `customdeploy_bps9_recalc` on `ESTIMATE`, status Testing.

Run: a new Quote on the standard quote form. A customer was set, then an item line added (quantity 1, rate 5) and committed, then removed, all through the page's own `N/currentRecord` API in the console (`selectNewLine`, `setCurrentSublistText`, `setCurrentSublistValue`, `commitLine`, `removeLine`). These edits fired `sublistChanged` every time (the control), so the client event path ran; typing into the page was not tested.

## Results

SDF deploy: SUCCESS (21 of 21 steps).

The `bps9` console lines, summarized in order (entry point, sublist, operation, line count, and in parentheses what triggered it):

```text
sublistChanged item commit lines 0      (on load)
pageInit create
sublistChanged contacts commit lines 0  (customer set)
sublistChanged item commit lines 0      (customer set)
sublistChanged item commit lines 1      (line committed; total 0 -> 5)
sublistChanged item remove lines 0      (line removed; total 5 -> 0)
```

`recalc` was never called, though the item sublist changed the Quote's total twice.

## Explanation

A returned `recalc` is never called: `sublistChanged` fired on every sublist change, including the two that changed the total, and `recalc` on none. With [client-recalc-entry-point](client-recalc-entry-point.md) (a script returning only `recalc` is refused, "must implement one script type function"), `recalc` is not a 2.x client entry point: NetSuite neither counts it nor calls it. This agrees with the upgrade skill.

## Decision

The `entryPoints` rule keeps reporting a returned `recalc` in a client script, `error` as before. Its source comment in `src/lib/inference.ts` now cites this page with [client-recalc-entry-point](client-recalc-entry-point.md): "is never called" is verified. The page is added to the rule's verifications.

## Cleanup

Created by SDF: the client script `customscript_bps9_recalc` with its deployment `customdeploy_bps9_recalc` on Estimate (status Testing), and its file `bps9_recalc.js` in `/SuiteScripts/probe192i/`. The Quote was never saved (its unsaved page was discarded).

Removed (2026-12-17, with the batch's other kit, [apiversion-invalid-value](apiversion-invalid-value.md)): the deployment was deleted with `N/record` (found with `N/search`), the script record by posting its edit form with `delete=Delete`, the file by posting its edit form with `delete_media=Delete`, and the `probe192i` folder with `N/record`. SuiteQL then counted scripts `customscript_bps9%`, deployments `customdeploy_bps9%`, files `bps9%` and folders `probe192i%`: each 0.
