# `console` does not exist in a server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet, `@NApiVersion 2.1` (the engine check reports 2.1)
- **Probe:** [verification/probes/server-console.js](../../../verification/probes/server-console.js)
- **Contradictions settled:** none
- **Issue:** [#229](https://github.com/nemchik/biome-plugin-suitescript/issues/229), and the level of `noServerConsole` left open in [#208](https://github.com/nemchik/biome-plugin-suitescript/issues/208)

## Test

```js
/**
 * Does `console.*` output from a server script reach the execution log, or go
 * nowhere? `noServerConsole`'s level depends on it (#208). Each `console`
 * method and, as controls, `log.debug`, `log.audit` and `log.error` write a
 * title or text carrying a marker unique to the run. The probe then reads the
 * execution log (`scriptnote`, see script-note-read) for rows carrying the
 * marker, and reports their count by log type, never their text. If the
 * controls are missing too, the log was not written yet or the deployment's
 * log level hid them, and the console counts are no evidence; the probe reads
 * three times to give a late write a chance.
 *
 * It declares SuiteScript (`ADMI_CUSTOMSCRIPT`), which reading `scriptnote`
 * needs (script-note-read).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission ADMI_CUSTOMSCRIPT VIEW
 * @rule noServerConsole
 */
define(["N/log", "N/query"], (log, query) => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                const value = fn();
                result[key] = value === undefined ? "ok" : value;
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
        t("typeof console", () => typeof console);
        const methods = ["debug", "error", "info", "log", "trace", "warn"];
        t("typeof console methods", () => {
            const out = {};
            for (const m of methods) out[m] = typeof console[m];
            return out;
        });

        const marker = `ssvconsole${Date.now()}`;
        for (const m of methods) {
            t(`console.${m}`, () => console[m](`${marker} console.${m}`));
        }
        t("log.debug (control)", () =>
            log.debug({ details: "control", title: `${marker} log.debug` }),
        );
        t("log.audit (control)", () =>
            log.audit({ details: "control", title: `${marker} log.audit` }),
        );
        t("log.error (control)", () =>
            log.error({ details: "control", title: `${marker} log.error` }),
        );

        // Counts by log type of the rows that carry the marker, with the source
        // each came from: a console row is told apart by the method name in it.
        const sql = `SELECT sn.type AS t, sn.title AS title, sn.detail AS detail FROM scriptnote sn WHERE sn.title LIKE '%${marker}%' OR sn.detail LIKE '%${marker}%'`;
        for (const attempt of [1, 2, 3]) {
            t(`execution log rows, read ${attempt}`, () => {
                const counts = {};
                for (const row of query
                    .runSuiteQL({ query: sql })
                    .asMappedResults()) {
                    const text = `${row.title || ""} ${row.detail || ""}`;
                    const source =
                        /(console|log)\.(debug|error|info|log|trace|warn|audit)/.exec(
                            text,
                        );
                    const key = `${source ? source[0] : "unknown source"} as ${row.t}`;
                    counts[key] = (counts[key] || 0) + 1;
                }
                return counts;
            });
        }
        return result;
    },
}));
```

## Results

```json
{
    "console.debug": "THROWS: ReferenceError: console is not defined",
    "console.error": "THROWS: ReferenceError: console is not defined",
    "console.info": "THROWS: ReferenceError: console is not defined",
    "console.log": "THROWS: ReferenceError: console is not defined",
    "console.trace": "THROWS: ReferenceError: console is not defined",
    "console.warn": "THROWS: ReferenceError: console is not defined",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "execution log rows, read 1": {
        "log.audit as AUDIT": 1,
        "log.debug as DEBUG": 1,
        "log.error as ERROR": 1
    },
    "execution log rows, read 2": {
        "log.audit as AUDIT": 1,
        "log.debug as DEBUG": 1,
        "log.error as ERROR": 1
    },
    "execution log rows, read 3": {
        "log.audit as AUDIT": 1,
        "log.debug as DEBUG": 1,
        "log.error as ERROR": 1
    },
    "log.audit (control)": "ok",
    "log.debug (control)": "ok",
    "log.error (control)": "ok",
    "typeof console": "undefined",
    "typeof console methods": "THROWS: ReferenceError: console is not defined"
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "ADMI_CUSTOMSCRIPT": "VIEW"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4970,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

`console` is not defined in a 2.1 RESTlet: `typeof console` is `undefined`, and each of `console.debug`, `error`, `info`, `log`, `trace` and `warn` throws `ReferenceError: console is not defined`. So server `console` output is not just lost: the call throws, and an uncaught one ends the script. The controls prove the execution log was readable and written: `log.debug`, `log.audit` and `log.error` each produced one row of the matching type, on all three reads, and no row came from `console`.

The SAFE guide (pitfall 107) says to use `log.debug()` only in server scripts and `console.log()` in client scripts; the rule's earlier comment assumed, unverified, that `console` ran on the server and its output went nowhere. The probe shows the stronger failure. Tested in a RESTlet only.

## Decision

The maintainer's decision on #208 was to raise `noServerConsole` to `error` in `recommended` if the probe showed server `console` output is lost. It is lost, and the call also throws, so under [ADR 0013](../../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md) it breaks: `noServerConsole` is now `error` and in `recommended`. It now reports every `console.*` call in a server script, not only the five methods it mapped: `console` itself is undefined, so `console.trace` (read by the probe) and any other member throw too, and its message says the call throws. The rule's source comment cites this page.
