# A SuiteScript 2.1 Custom GL Lines plug-in runs and adds lines

- **NetSuite version:** 2026.2
- **Account type:** sandbox (Custom GL Lines feature enabled)
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: a 2.1 `customglplugin` implementation and a 2.1 driver Suitelet created with SuiteCloud `project:deploy`; the implementation configured and enabled in the UI; the driver opened with a same-origin `fetch` in the logged-in browser session to create a throwaway journal entry, read its accounting lines and delete it; the plug-in's execution log read afterwards; everything deleted afterwards
- **Script type:** Custom GL Lines plug-in (`CustomGLPlugin`), Suitelet (driver)
- **Contradictions settled:** C-033 (for Custom GL Lines)
- **Issue:** [#236](https://github.com/nemchik/biome-plugin-suitescript/issues/236) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)); earlier [#209](https://github.com/nemchik/biome-plugin-suitescript/issues/209), [#210](https://github.com/nemchik/biome-plugin-suitescript/issues/210)

Oracle's "Available Core Plug-ins" table lists Custom GL Lines as "SuiteScript 1.0" only, while its "SuiteScript 2.1 JSDoc Tags" page lists `CustomGLPlugin` as a 2.1 `@NScriptType` value (C-033). [sdf-validate-tags](sdf-validate-tags.md) showed SDF creates a 2.1 implementation; whether it runs was open.

## Test

The plug-in:

```js
/**
 * Check 7 (#236, C-033): a 2.1 Custom GL Lines plug-in. Adds a 1.00 debit and
 * a 1.00 credit on the first standard line's account, only for a transaction
 * whose memo is "bps3 gl probe".
 *
 * @NApiVersion 2.1
 * @NScriptType CustomGLPlugin
 */
define(["N/log"], (log) => {
    const customizeGlImpact = (context) => {
        const info = { keys: Object.keys(context) };
        try {
            const rec = context.transactionRecord;
            info.type = rec.type;
            info.memo = rec.getValue({ fieldId: "memo" });
            const std = context.standardLines;
            info.stdCount = std.count;
            if (info.memo !== "bps3 gl probe") {
                log.debug("bps3 gl skipped", JSON.stringify(info));
                return;
            }
            let account;
            for (let i = 0; i < std.count && !account; i++) {
                const line = std.getLine({ index: i });
                if (i === 0) info.line0Keys = Object.keys(line);
                account = line.accountId;
            }
            info.hasAccount = !!account;
            const cust = context.customLines;
            const d = cust.addNewLine();
            d.accountId = account;
            d.debitAmount = 1;
            d.memo = "bps3 custom debit";
            const c = cust.addNewLine();
            c.accountId = account;
            c.creditAmount = 1;
            c.memo = "bps3 custom credit";
            info.customCount = cust.count;
            info.added = true;
        } catch (e) {
            info.error = `${e.name}: ${e.message}`;
        }
        log.audit("bps3 gl", JSON.stringify(info));
    };
    return { customizeGlImpact };
});
```

Its SDF object:

```xml
<customglplugin scriptid="customscript_bps3_gl21">
  <name>bps3 gl21</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/probe192c/bps3_gl21.js]</scriptfile>
  <loglevel>DEBUG</loglevel>
  <status>TESTING</status>
</customglplugin>
```

Setup in the UI after the deploy: the implementation's **Configure** button opens "Custom GL Lines: Configuration" (Transaction Type, Subsidiaries and Accounting Books multi-selects; Asynchronous, Run in Closed Periods, Effective and End Date). Journal, four subsidiaries (not the elimination one) and the primary accounting book were selected and saved. Saving redirects to Manage Plug-In Implementations, where the new implementation was **unchecked** (not enabled); it was checked and saved. A later SDF redeploy kept the configuration and the enablement.

The driver Suitelet (2.1, `@NScriptType Suitelet`), with `action=create`, `action=lines` and `action=delete`; abridged: its JSDoc block and the SuiteQL lookup of a subsidiary and two expense accounts are left out:

```js
define(["N/record", "N/query"], (record, query) => {
    const onRequest = (context) => {
        const p = context.request.parameters;
        const out = {};
        try {
            if (p.action === "create") {
                // Finds a subsidiary and two expense accounts from recent journals
                // (or takes them as parameters), then:
                const je = record.create({ type: record.Type.JOURNAL_ENTRY });
                je.setValue({ fieldId: "subsidiary", value: sub });
                je.setValue({ fieldId: "memo", value: "bps3 gl probe" });
                try {
                    je.setValue({ fieldId: "approvalstatus", value: 2 });
                } catch (e) {
                    out.approval = `${e.name}`;
                }
                [
                    [a1, 5, 0],
                    [a2, 0, 5],
                ].forEach(([acct, dr, cr], line) => {
                    je.setSublistValue({
                        sublistId: "line",
                        fieldId: "account",
                        line,
                        value: acct,
                    });
                    if (dr)
                        je.setSublistValue({
                            sublistId: "line",
                            fieldId: "debit",
                            line,
                            value: dr,
                        });
                    if (cr)
                        je.setSublistValue({
                            sublistId: "line",
                            fieldId: "credit",
                            line,
                            value: cr,
                        });
                    je.setSublistValue({
                        sublistId: "line",
                        fieldId: "memo",
                        line,
                        value: "bps3 standard",
                    });
                });
                out.id = je.save();
            } else if (p.action === "lines") {
                out.lines = query
                    .runSuiteQL({
                        query: `SELECT tal.transactionline line, tal.debit, tal.credit, tal.posting, tl.memo
            FROM transactionaccountingline tal LEFT JOIN transactionline tl
            ON tl.transaction = tal.transaction AND tl.id = tal.transactionline
            WHERE tal.transaction = ? ORDER BY tal.transactionline`,
                        params: [p.id],
                    })
                    .asMappedResults();
            } else if (p.action === "delete") {
                record.delete({ type: record.Type.JOURNAL_ENTRY, id: p.id });
                out.deleted = true;
            }
        } catch (e) {
            out.error = `${e.name}: ${e.message}`;
        }
        context.response.write(JSON.stringify(out));
    };
    return { onRequest };
});
```

## Results

The journal's accounting lines (`action=lines`):

```json
[
    {
        "line": 0,
        "debit": 5,
        "credit": null,
        "posting": "F",
        "memo": "bps3 standard"
    },
    {
        "line": 1,
        "debit": null,
        "credit": 5,
        "posting": "F",
        "memo": "bps3 standard"
    },
    {
        "line": 2,
        "debit": 1,
        "credit": null,
        "posting": "F",
        "memo": "bps3 custom debit"
    },
    {
        "line": 3,
        "debit": null,
        "credit": 1,
        "posting": "F",
        "memo": "bps3 custom credit"
    }
]
```

The plug-in's execution log, two identical AUDIT entries "bps3 gl" for the one save:

```json
{
    "keys": ["book", "standardLines", "customLines", "transactionRecord"],
    "type": "journalentry",
    "memo": "bps3 gl probe",
    "stdCount": 2,
    "line0Keys": [
        "isTaxable",
        "isPosting",
        "getSegmentValueId",
        "taxAmount",
        "locationId",
        "taxType",
        "id",
        "debitAmount",
        "taxItemId",
        "memo",
        "classId",
        "accountId",
        "creditAmount",
        "entityId",
        "subsidiaryId",
        "taxableAmount",
        "departmentId",
        "amount"
    ],
    "hasAccount": true,
    "customCount": 2,
    "added": true
}
```

`action=delete` returned `{"deleted":true}`; a SuiteQL count of journals with the memo "bps3 gl probe" was 0 afterwards. The driver's first attempt saved nothing (`USER_ERROR: Please enter value(s) for: Account`: its own account lookup found none); the second was given a subsidiary and two expense accounts.

## Explanation

A Custom GL Lines plug-in written in SuiteScript 2.1 is accepted, runs on a journal save, and its custom lines reach the transaction's accounting lines. Oracle's "Available Core Plug-ins" table, which says Custom GL Lines is SuiteScript 1.0 only, is wrong at 2026.2; the JSDoc tags page is right to list `CustomGLPlugin`.

The 2.x interface seen: `customizeGlImpact(context)` with `book`, `standardLines`, `customLines` and `transactionRecord`; a standard line (`standardLines.getLine({ index })`) has the properties listed in `line0Keys`; `customLines.addNewLine()` returns a line that takes `accountId`, `debitAmount`, `creditAmount` and `memo`.

A newly deployed implementation does nothing until it is configured (transaction types, subsidiaries, books) and enabled on Manage Plug-In Implementations; SDF does neither.

Not tested: approval and posting (every line shows `posting` F; the journal was probably pending approval), transaction types other than Journal, and the GL Impact page (the accounting lines were read with SuiteQL). The log was written twice for one save; why was not examined.

Email Capture stays rejected for 2.1 at upload and SDF creation ([nscripttype-value-case](nscripttype-value-case.md), [sdf-validate-tags](sdf-validate-tags.md)); this page settles C-033 only for Custom GL Lines.

## Decision

C-033 is verified for Custom GL Lines: the plug-in runs in 2.1. `requireScriptType` already accepts `CustomGLPlugin` (#192), so no rule changes; its source comment and `src/lib/script-types.ts` cite this page. The cleanup lessons (deletion order of a plug-in implementation, configure and enable after deploy) are in [automation.md](../automation.md) "Lessons".
