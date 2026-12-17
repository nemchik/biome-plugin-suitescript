# `N/log` in a client script attached to a form, and deployed at the record level

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: a custom record type and a record-level client script deployed with SuiteCloud `project:deploy` in a throwaway SDF project, a second copy of the script attached to a custom entry form's Custom Code in the UI, new records opened in the browser (not saved), and the script execution log read with SuiteQL on `scriptnote`. Everything was deleted afterwards (see Cleanup)
- **Script type:** ClientScript
- **Contradictions settled:** none
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's [N/log module page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4574548135.html): in a client script attached to a form, "calls to any log function ... are ignored", while a client script deployed at the record level logs. `noClientLog` reports `log.*` in a client script as `error` (ADR 0013: an ignored call is a silent no-op) and is in no preset because it cannot tell the two deployments apart (ADR 0005).

## Test

`bps8_log_form.js`, attached as the Custom Code script file of a custom entry form `bps8 log form` on a custom record type `bps8 log` (one text field):

```js
/**
 * Hand check for noClientLog (spec #192, batch 8). Oracle (N/log): log calls in
 * a client script attached to a form are ignored, and work in a client script
 * deployed at the record level. This copy is the form-level one (a custom form's Custom Code).
 * pageInit shows a banner and a console line, then calls every log level with
 * the title "bps8 form <level>" and a detail naming the page load's time.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/log", "N/ui/message"], (log, message) => {
    const LABEL = "log-form";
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
        const stamp = new Date().toISOString();
        const done = {};
        for (const level of ["debug", "audit", "error", "emergency"]) {
            try {
                log[level]({
                    details: `form ${context.mode} ${stamp}`,
                    title: `bps8 form ${level}`,
                });
                done[level] = "called";
            } catch (e) {
                done[level] = `THROWS: ${e.name}: ${e.message}`;
            }
        }
        note("pageInit", { mode: context.mode, stamp, log: done });
        banner(`pageInit ran (form), log calls: ${JSON.stringify(done)}`);
    };
    return { pageInit };
});
```

`bps8_log_record.js` is the same file with `form` replaced by `record` in the label, titles, details and banner (`LABEL = "log-record"`, titles `bps8 record <level>`). It is a script record `customscript_bps8_log_record` with a record-level deployment on `bps8 log` (Testing, log level Debug).

Steps: open a new `bps8 log` record with the standard form, then switch the Custom Form field to `bps8 log form` (the page reloads); three page loads in all, nothing saved. About two minutes later, read the log in the same tab's console:

```js
require(["N/query"], function (query) {
    try {
        var rows = query
            .runSuiteQL({
                query: "SELECT sn.type AS lvl, sn.title AS title, sn.detail AS detail, sn.date AS dt FROM scriptnote sn WHERE sn.title LIKE 'bps8 %'",
            })
            .asMappedResults();
        console.log(
            "LOG " + rows.length + " row(s) " + JSON.stringify(rows, null, 1),
        );
    } catch (e) {
        console.log("LOG THROWS " + e.name + ": " + e.message);
    }
});
```

## Results

- The custom form saved with `bps8_log_form.js` as its Custom Code script file, with no message. (Choosing a file that is not a client script there first raised the alert "SuiteScript version 2 file used for form scripts must implement client script type.")
- Standard form: one banner `bps8 log-record`; its console line shows every log call `called` (none threw).
- Custom form: banners `bps8 log-form` and `bps8 log-record`; both console lines show every log call `called` (none threw).
- Script execution log: 12 rows, all from `customscript_bps8_log_record`: `bps8 record debug`, `audit`, `error` and `emergency` for each of three page loads. No `bps8 form ...` row.

## Explanation

Oracle's claim holds. A 2.1 client script attached to a form as Custom Code runs (its banner showed), its `log.*` calls do not throw, and nothing it logs reaches the script execution log. The same code deployed at the record level logs every level, on the same page load. So the form-level call is a silent no-op, as `noClientLog` says, and the record-level deployment works, which is why the rule guesses.

## Decision

`noClientLog` stays `error` and in no preset (ADR 0005: it cannot tell the deployments apart). Its source comment now cites this page, and the README drops the "unverified" mark.

## Cleanup

Created: the custom record type `customrecord_bps8_log`; the client script `customscript_bps8_log_record` with its record-level deployment `customdeploy_bps8_log_record`; the custom entry form "bps8 log form" on `customrecord_bps8_log`; and the files `bps8_log_form.js` and `bps8_log_record.js` in `/SuiteScripts/probe192h/`. The new records were opened but not saved.

Removed: the custom form was deleted from its form page first, before its record type. The deployment was deleted with `N/record`, then the script record, then the custom record type, then the two files and the `probe192h` folder. SuiteQL then counted what was left with the batch's names: scripts `customscript_bps8%`, deployments `customdeploy_bps8%`, custom record types `customrecord_bps8%`, files `bps8%` and folders `probe192h%`. Each count was 0 (re-run 2026-12-17). The account preference "Execute SuiteScript 2.0 Server Scripts as 2.1" was confirmed unchecked.
