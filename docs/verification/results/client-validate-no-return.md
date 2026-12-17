# `saveRecord` and `validateField` with no return statement

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: custom record types, each with a record-level client script, deployed with SuiteCloud `project:deploy` in a throwaway SDF project and driven through the browser UI. Everything was deleted afterwards (the record types with the record the control saved)
- **Script type:** ClientScript
- **Contradictions settled:** none
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's [saveRecord](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4410693749.html) and [validateField](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4410693152.html) pages: each returns "true if ... valid, false otherwise", and say nothing about a function that returns no value. `requireClientValidateReturn` reports a validator with no `return <value>` as `error` (ADR 0013), on the claim that `undefined` is falsy, so the save or the change is silently rejected. The `async` case is on [client-validate-async](client-validate-async.md).

## Test

`bps8_vnoret.js`, record-level deployment on a custom record type `bps8 vnoret` (one text field, no name field):

```js
/**
 * Hand check for requireClientValidateReturn (spec #192, batch 8): no return statement in either function.
 * Deployed only to the record type "bps8 vnoret". Every call shows a banner
 * and a console line, and is kept in sessionStorage key bps8.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/ui/message"], (message) => {
    const LABEL = "vnoret";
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

    const pageInit = (context) => {
        note("pageInit", { mode: context.mode });
        banner(`pageInit ran (${context.mode})`);
    };
    function validateField(context) {
        const value = context.currentRecord.getValue({
            fieldId: context.fieldId,
        });
        note("validateField", {
            fieldId: context.fieldId,
            value: String(value),
        });
        banner(`validateField called for ${context.fieldId}`);
    }
    function saveRecord(context) {
        const value = context.currentRecord.getValue({
            fieldId: "custrecord_bps8_vnoret_txt",
        });
        note("saveRecord", { value: String(value) });
        banner("saveRecord called");
    }
    return { pageInit, saveRecord, validateField };
});
```

The control `bps8_vtrue.js`, on its own record type `bps8 vtrue`, is the same with `LABEL = "vtrue"`, its own field id, and `return true;` as the last statement of `validateField` and `saveRecord`.

Steps on a new record of each type: type `abc` in the text field and press Tab; then, on a fresh page with the field untouched, click Save.

## Results

`bps8 vnoret`:

- Typing `abc` and pressing Tab: `validateField` was called (twice); the value stayed `abc`, and focus stayed in the field (`document.activeElement` was the field). Clicking Save then called `validateField` again, did not call `saveRecord`, and the page stayed in create mode with no record id.
- Fresh page, field untouched, Save: `saveRecord` was called; the page stayed in create mode, no record id, no alert.

`bps8 vtrue` (control):

- Typing `abc` and pressing Tab: `validateField` was called once and focus moved on to the next field.
- Untouched, Save: `saveRecord` was called and the record saved (view mode, with a record id).

A third type, `bps8 vfalse` (both functions `return false`), was deployed but not run: `vnoret` against the `vtrue` control already shows the rejected behavior.

## Explanation

A `validateField` or `saveRecord` that returns no value rejects, exactly as one returning `false` would: the field change is held (focus stays in the field) and the save is blocked, with no alert or message. The `return true` control accepts both. So a validator that forgets its return silently blocks the user, which is what the rule's message says. `validateLine`, `validateInsert` and `validateDelete` with no return were not run; Oracle documents them the same way.

## Decision

`requireClientValidateReturn` stays `error` in `recommended`. Its source comment now cites this page for the no-return case (`saveRecord` and `validateField`), and the README drops the "unverified" mark.
