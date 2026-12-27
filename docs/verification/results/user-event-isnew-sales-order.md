# On a new sales order made by a script, `isNew` is `true` in `beforeLoad`; its other entry points were not reached

- **NetSuite version:** 2026.2
- **Account type:** sandbox (the "Execute SuiteScript 2.x Server Scripts as" preferences were not read in this check)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1 (a user event and a driver Suitelet, both in Testing status), the Suitelet opened in the logged-in browser, and the execution log read back with SuiteQL
- **Script type:** User Event script (2.1)
- **Contradictions settled:** none
- **Issue:** [#199](https://github.com/nemchik/biome-plugin-suitescript/issues/199)
- **State:** incomplete. No sales order was saved, and the objects of the third deploy are still in the sandbox

[user-event-context-members](user-event-context-members.md) tested `isNew` on custom records and a task, and left a transaction open. This check was meant to create, edit and copy one sales order.

## Test

The user event, as deployed the third time. In the first two deploys it called `report` directly, without `safely`:

```js
/**
 * Hand check: isNew in each entry point on a sales order; it only logs.
 *
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/log", "N/runtime"], (log, runtime) => {
    const report = (entry, context) => {
        // Every other sales order is left alone: only the driver Suitelet's saves are logged.
        if (runtime.executionContext !== runtime.ContextType.SUITELET) return;
        const rec = context.newRecord;
        const memo = String(rec.getValue({ fieldId: "memo" }) || "");
        if (memo && !memo.startsWith("bpsev4 ")) return;
        log.audit({
            title: "bpsev4 " + entry + " " + context.type,
            details: JSON.stringify({
                memo,
                isNew: rec.isNew,
                typeofIsNew: typeof rec.isNew,
                hasId: Boolean(rec.id),
                hasOldRecord: Boolean(context.oldRecord),
            }),
        });
    };
    // A failure in this script must not stop the save.
    const safely = (entry) => (context) => {
        try {
            report(entry, context);
        } catch (e) {
            log.error({
                title: "bpsev4 " + entry + " failed",
                details: e.name + ": " + e.message,
            });
        }
    };
    return {
        beforeLoad: safely("beforeLoad"),
        beforeSubmit: safely("beforeSubmit"),
        afterSubmit: safely("afterSubmit"),
    };
});
```

The driver Suitelet creates a sales order with one line, status Pending Approval, saves it, changes its memo, copies it, saves the copy and deletes both. Before the copy it reads back the status and the email settings, and it stops if a transaction or a message was made from the order.

## Results

| Attempt | Deploy                                                                                           | Run                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 1       | refused: the driver read `record.Type` at module scope (`SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE`) | none                                                                                                   |
| 2       | created                                                                                          | `TypeError: Cannot read property 'length' of undefined` in the driver's first query, before any record |
| 3       | created                                                                                          | stopped after the `beforeLoad` of the create; the browser stopped responding and the answer was lost   |

The only entry the user event logged, in attempt 3:

```text
bpsev4 beforeLoad create
{"memo":"","isNew":true,"typeofIsNew":"boolean","hasId":false,"hasOldRecord":false}
```

No sales order was saved in any attempt.

## Explanation

In `beforeLoad` of a create by a Suitelet, a sales order gives what the custom records gave: `isNew` is `true`. Attempts 1 and 2 failed through mistakes in the driver. Why attempt 3 stopped is not known: the order failed while it was filled in or checked, or the request was cut off.

Not tested: `beforeSubmit` and `afterSubmit`, an edit, a copy, a save on the form, any other transaction type, and 2.0 or 2.x.

## Decision

No rule was changed with this page. What [user-event-context-members](user-event-context-members.md) says about the type definitions' pull request #467 still holds: whether `isNew` is `false` in `beforeSubmit` when a transaction is created is open.

## Cleanup

- **Attempts 1 and 2:** the two script records, their two deployments and two files were deleted the same day with the check's other objects, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found nothing with the check's prefix.
- **Attempt 3:** not done yet. Two script records, their two deployments, two files and the folder are still there, because the browser stopped responding.

After attempt 3, SuiteQL found no new transaction, message or task, no new record in the integration tables checked, and no deleted transaction. A scheduled job of the account that tracks changes to scripts ran in the meantime and logged the two script records. No setting was changed.
