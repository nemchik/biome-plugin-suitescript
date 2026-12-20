# `log` and `util` are globals in a User Event script, and rebinding them hides the global and breaks nothing

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-20
- **Method:** hand check by an agent with the maintainer's authorization (ADR 0015), not a runner probe: two files uploaded to the File Cabinet (`SuiteScripts`) through the UI's file form, a script record created from the entry file on Customization > Scripting > Scripts > New, a deployment created with `N/record` from a page console, deployed on the Competitor record type (status Testing, so it runs only for the script owner) and triggered by opening a new Competitor record page, never saved, which fires `beforeLoad` in create mode; the result was read back from the execution log with SuiteQL. Everything but the execution log entries was deleted afterwards (see Cleanup)
- **Script type:** User Event script
- **Contradictions settled:** C-001 (User Event script)
- **Issue:** [#68](https://github.com/nemchik/biome-plugin-suitescript/issues/68)

[globals-log-util](globals-log-util.md) and [globals-shadowing](globals-shadowing.md) (a RESTlet), and their Suitelet pages, check whether `log` and `util` are globals equal to the `N/log` and `N/util` modules, and what rebinding the names does. The verification runner hosts only RESTlets and Suitelets, so this runs both checks by hand in a User Event script's `beforeLoad` (create). [globals-log-util-mapreduce](globals-log-util-mapreduce.md), [globals-log-util-scheduled](globals-log-util-scheduled.md) and [globals-shadowing-client](globals-shadowing-client.md) ran the same files in the other script types.

## Test

Two files. `bps68_ue.js`, the 2.1 entry file, runs the globals check inline (`globalsCheck` is a copy of `run()` in [verification/probes/globals-log-util-suitelet.js](../../../verification/probes/globals-log-util-suitelet.js), with only the log message changed) and the shadowing check from a library module, and writes one JSON object, keys sorted, in one `log.audit` entry titled `bps68 userevent create`:

```js
/**
 * Hand check for #68 (biome-plugin-suitescript): the globals-log-util check
 * inline (globalsCheck is a copy of run() in
 * verification/probes/globals-log-util-suitelet.js) and the globals-shadowing
 * check from bps68_shadow_lib.js, in one script type the runner cannot host.
 * Output: one JSON object, keys sorted.
 *
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/log", "N/util", "./bps68_shadow_lib"], (
    logModule,
    utilModule,
    shadow,
) => {
    const globalsCheck = () => {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        t("engine", () => ({
            graal: typeof Graal,
            guess:
                typeof Object.prototype.toSource === "function"
                    ? "2.0"
                    : typeof Promise === "function"
                      ? "2.1"
                      : "unknown",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        }));
        t("typeof log (global)", () => typeof log);
        t("typeof util (global)", () => typeof util);
        t("log.debug works as a global", () => {
            log.debug("probe", "global log works in a hand check");
            return "ok";
        });
        t("N/log module is the global log", () => logModule === log);
        t("N/util module is the global util", () => utilModule === util);
        t("util.isArray works as a global", () => util.isArray([]));
        return result;
    };

    const sorted = (value) => {
        if (Array.isArray(value)) return value.map(sorted);
        if (value && typeof value === "object") {
            const out = {};
            for (const key of Object.keys(value).sort())
                out[key] = sorted(value[key]);
            return out;
        }
        return value;
    };

    const output = () => {
        try {
            return JSON.stringify(
                sorted({ globals: globalsCheck(), shadowing: shadow.check() }),
            );
        } catch (e) {
            return JSON.stringify({ THROWS: `${e.name}: ${e.message}` });
        }
    };

    return {
        beforeLoad: (context) => {
            logModule.audit({
                title: `bps68 userevent ${context.type}`,
                details: output(),
            });
        },
    };
});
```

`bps68_shadow_lib.js`, the library, holds the shadowing check (`check()` is a copy of `run()` in [verification/probes/globals-shadowing-suitelet.js](../../../verification/probes/globals-shadowing-suitelet.js), with only the log message changed). Its `define` binds `N/log` to a parameter named `util` and `N/util` to one named `log`:

```js
/**
 * Hand check for #68 (biome-plugin-suitescript): the globals-shadowing
 * check as a library module, loaded by each script type's entry file. The
 * body of check() is a copy of run() in
 * verification/probes/globals-shadowing-suitelet.js.
 *
 * @NApiVersion 2.1
 */
define(["N/log", "N/util"], (util, log) => ({
    check() {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        t("engine", () => ({
            graal: typeof Graal,
            guess:
                typeof Object.prototype.toSource === "function"
                    ? "2.0"
                    : typeof Promise === "function"
                      ? "2.1"
                      : "unknown",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        }));
        t("util (bound to N/log): typeof debug", () => typeof util.debug);
        t("util (bound to N/log): typeof isArray", () => typeof util.isArray);
        t("log (bound to N/util): typeof isArray", () => typeof log.isArray);
        t("log (bound to N/util): typeof debug", () => typeof log.debug);
        t("log.isArray([]) on the shadowing binding", () => log.isArray([]));
        t("util.debug call on the shadowing binding", () => {
            util.debug("probe", "N/log bound to util in a hand check");
            return "ok";
        });
        return result;
    },
}));
```

The files were uploaded byte for byte: the SHA-256 of each, computed locally and again in the browser from the uploaded text, matched.

Run: the deployment is on the Competitor record type (status Testing, log level Debug; Competitor was picked because a new record page loads with nothing mandatory to save and no one else uses it here). Opening Lists > Relationships > Competitors > New fired `beforeLoad` with `context.type` `create`. The page was left without saving, so no record was created (SuiteQL counted 0 competitor records afterwards). The same page also ran the client half ([globals-shadowing-client](globals-shadowing-client.md)).

Read back:

```sql
SELECT title, type, LENGTH(detail) AS len, detail
FROM scriptnote
WHERE title LIKE 'bps68%'
```

## Results

The run wrote one `AUDIT` entry titled `bps68 userevent create`, `detail` 717 characters, which parses as JSON:

```json
{
    "globals": {
        "N/log module is the global log": true,
        "N/util module is the global util": true,
        "engine": {
            "graal": "undefined",
            "guess": "2.1",
            "promise": "function",
            "toSource": "undefined"
        },
        "log.debug works as a global": "ok",
        "typeof log (global)": "object",
        "typeof util (global)": "object",
        "util.isArray works as a global": true
    },
    "shadowing": {
        "engine": {
            "graal": "undefined",
            "guess": "2.1",
            "promise": "function",
            "toSource": "undefined"
        },
        "log (bound to N/util): typeof debug": "undefined",
        "log (bound to N/util): typeof isArray": "function",
        "log.isArray([]) on the shadowing binding": true,
        "util (bound to N/log): typeof debug": "function",
        "util (bound to N/log): typeof isArray": "undefined",
        "util.debug call on the shadowing binding": "ok"
    }
}
```

The `detail` of the Map/Reduce, Scheduled and User Event entries is the same text (SuiteQL: 3 entries, 1 distinct `detail`), and the client script's `pageInit` produced it too (string comparison `true` in the browser). Its SHA-256 begins `bf2f4806cf937a8b`. The `probe` debug messages both checks write (`global log works in a hand check`, `N/log bound to util in a hand check`) were in the execution log, four of each across the four runs; they were counted, not matched to a run.

## Explanation

User Event scripts behave as RESTlets and Suitelets do. `log` and `util` exist as globals, `log.debug` and `util.isArray` work through them, and they are the same objects the `N/log` and `N/util` modules return, so the learning skill's "not globally available" is wrong here too. A `define` parameter named `util` bound to `N/log` has `debug` and no `isArray`, one named `log` bound to `N/util` has `isArray` and no `debug`, and calls through both work: the local binding hides the global in its scope and nothing fails. The upgrade skill's "can break logging or utility calls" holds only in that sense. The engine report shows the 2.1 engine (`Promise`, no `Object.prototype.toSource`). Only `beforeLoad` in create mode ran; `beforeSubmit`, `afterSubmit` and the view and edit modes were not run here, since they would need a saved record; [globals-log-util-entry-points](globals-log-util-entry-points.md) ran `beforeLoad`, `beforeSubmit` and `afterSubmit` on create and edit later the same day, with the same result.

The shadowing check ran in a library module the entry file loads, not in the entry module itself; both run in the same script and see the same globals, which the globals check in the entry file shows.

## Decision

C-001 now cites this page for User Event scripts. ADR 0006 already follows the documentation, and `noGlobalShadowing` stays `warn` (its message names the hidden global and claims no failure); it can cite this page beside the RESTlet and Suitelet ones. No rule changes.

## Cleanup

Created for this script type: the script record `customscript_bps68_ue` (User Event, API version 2.1) and its deployment `customdeploy_bps68_ue` (Competitor, status Testing). A first deployment of it on the Department record type was deleted at once, before any run, when the client script could not be deployed there (`INVALID_KEY_OR_REF: Invalid recordtype reference key DEPARTMENT.`), so both moved to Competitor.

Shared by all four script types of this hand check ([globals-log-util-mapreduce](globals-log-util-mapreduce.md), [globals-log-util-scheduled](globals-log-util-scheduled.md), [globals-log-util-userevent](globals-log-util-userevent.md), [globals-shadowing-client](globals-shadowing-client.md)): the files `bps68_shadow_lib.js`, `bps68_mr.js`, `bps68_sched.js`, `bps68_ue.js` and `bps68_cs.js` in `SuiteScripts`, four script records, and five deployments (one deleted before any run; see the User Event page).

Removed (2026-12-20), in this order: the deployments with `N/record` `record.delete` from a page console; each script record by posting its edit form with `delete=Delete`; each file by posting its edit form with `delete_media=Delete`. SuiteQL then counted scripts `customscript_bps68%`, deployments `customdeploy_bps68%`, files `bps68%` and competitor records: each 0. The execution log entries (`bps68 ...` and the `probe` debug entries) stay as log history. No account setting, preference or feature was changed.
