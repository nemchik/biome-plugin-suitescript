# Rebinding `log` or `util` in a client script hides the global and breaks nothing

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-20
- **Method:** hand check by an agent with the maintainer's authorization (ADR 0015), not a runner probe: two files uploaded to the File Cabinet (`SuiteScripts`) through the UI's file form, a script record created from the entry file on Customization > Scripting > Scripts > New, a deployment created with `N/record` from a page console, deployed on the Competitor record type (status Testing, so it runs only for the script owner) and triggered by opening a new Competitor record page, never saved, which runs `pageInit` in create mode; the result was read from the page with the browser tool. Everything but the execution log entries was deleted afterwards (see Cleanup)
- **Script type:** ClientScript
- **Contradictions settled:** C-001 (the client half, shadowing)
- **Issue:** [#68](https://github.com/nemchik/biome-plugin-suitescript/issues/68)

[client-globals-and-record-id](client-globals-and-record-id.md) showed that `log` and `util` are globals in a client script and equal the modules. It did not run the shadowing check. This runs both checks in a deployed 2.1 client script, with the same files as [globals-log-util-mapreduce](globals-log-util-mapreduce.md), [globals-log-util-scheduled](globals-log-util-scheduled.md) and [globals-log-util-userevent](globals-log-util-userevent.md).

## Test

Two files. `bps68_cs.js`, the 2.1 entry file, runs the globals check inline (`globalsCheck` is a copy of `run()` in [verification/probes/globals-log-util-suitelet.js](../../../verification/probes/globals-log-util-suitelet.js), with only the log message changed) and the shadowing check from a library module. Its `pageInit` stores the JSON (keys sorted) on `window.bps68` and logs it to the console:

```js
/**
 * Hand check for #68 (biome-plugin-suitescript): the globals-log-util check
 * inline (globalsCheck is a copy of run() in
 * verification/probes/globals-log-util-suitelet.js) and the globals-shadowing
 * check from bps68_shadow_lib.js, in one script type the runner cannot host.
 * Output: one JSON object, keys sorted.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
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
        pageInit: (context) => {
            const text = output();
            window.bps68 = { mode: context.mode, text };
            console.log(`bps68 client ${context.mode} ${text}`);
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

Run: the deployment is on the Competitor record type (status Testing, log level Debug), beside the User Event deployment of [globals-log-util-userevent](globals-log-util-userevent.md). Opening a new Competitor record ran `pageInit` with `context.mode` `create`; `window.bps68` was then read from the page with the browser tool. The page was left without saving.

## Results

`window.bps68.mode` was `"create"` and `window.bps68.text` was 717 characters, which parse as:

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

It is the same text, compared as strings in the browser, as the `detail` the Map/Reduce, Scheduled and User Event runs wrote; its SHA-256 begins `bf2f4806cf937a8b`.

## Explanation

In a deployed 2.1 client script, as on the server, a `define` parameter named `util` bound to `N/log` has `debug` and no `isArray`, one named `log` bound to `N/util` has `isArray` and no `debug`, and calls through both work: the local binding hides the global in its scope and nothing fails. The globals half repeats [client-globals-and-record-id](client-globals-and-record-id.md): `log` and `util` are globals equal to the modules. Whether a client `log.debug` writes anything is a separate question (`noClientLog`). The shadowing check ran in a library module the entry file loads; both see the same globals.

## Decision

C-001 now cites this page for the client half of the shadowing check. `noGlobalShadowing` stays `warn`. No rule changes.

## Cleanup

Created for this script type: the script record `customscript_bps68_cs` (Client, API version 2.1) and its deployment `customdeploy_bps68_cs` (Competitor, status Testing).

Shared by all four script types of this hand check ([globals-log-util-mapreduce](globals-log-util-mapreduce.md), [globals-log-util-scheduled](globals-log-util-scheduled.md), [globals-log-util-userevent](globals-log-util-userevent.md), [globals-shadowing-client](globals-shadowing-client.md)): the files `bps68_shadow_lib.js`, `bps68_mr.js`, `bps68_sched.js`, `bps68_ue.js` and `bps68_cs.js` in `SuiteScripts`, four script records, and five deployments (one deleted before any run; see the User Event page).

Removed (2026-12-20), in this order: the deployments with `N/record` `record.delete` from a page console; each script record by posting its edit form with `delete=Delete`; each file by posting its edit form with `delete_media=Delete`. SuiteQL then counted scripts `customscript_bps68%`, deployments `customdeploy_bps68%`, files `bps68%` and competitor records: each 0. The execution log entries (`bps68 ...` and the `probe` debug entries) stay as log history. No account setting, preference or feature was changed.
