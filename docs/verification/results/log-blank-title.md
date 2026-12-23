# A blank log title is stored as "Untitled" by every log method, in both call forms

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner)
- **Script type:** Suitelet
- **Probe:** [verification/probes/log-blank-title.js](../../../verification/probes/log-blank-title.js)
- **Contradictions settled:** C-050 (for `log.debug`, `log.error` and `log.emergency`, the positional form and a Suitelet)
- **Issue:** [#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317) (spec [#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305))

## Test

```js
/**
 * What does each log method store for a blank title, in each call form?
 * log-title-length tested an empty, `null`, `undefined` and left-out title with
 * `log.audit({ ... })` in a RESTlet only; `requireLogTitle` reports the same for
 * `debug`, `error` and `emergency`, and for the positional form
 * `log.audit("", details)`, and assumes they behave alike. This runs every
 * method with every form in a Suitelet, so `audit` here also compares the two
 * script types. "No title, second argument" is `log.audit({ details }, "x")`,
 * which the rule words differently.
 *
 * Each case writes one row whose details name it, then the probe reads the
 * execution log (`scriptnote`) back by a marker unique to the run. Each method's
 * batch writes a titled control first and last: a missing row counts as "not
 * stored" only when both controls were read, and is "inconclusive" otherwise. A
 * row that names no case is listed under `rowsWithoutCase`, never dropped.
 *
 * A blank title with no details at all (`log.audit("")`) is not here: nothing in
 * its row could identify it. The probe prints only its own titles and details.
 * It declares SuiteScript (`ADMI_CUSTOMSCRIPT`), which reading `scriptnote`
 * needs.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @permission ADMI_CUSTOMSCRIPT VIEW
 * @rule requireLogTitle
 * @contradiction C-050
 */
define(["N/log", "N/query"], (log, query) => ({
    run() {
        const result = {};
        const started = Date.now();
        const marker = `ssvblank${started.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
        const FORMS = {
            "control first": (write, details) =>
                write({ details, title: "ssv control" }),
            // Last, so a row still missing after it was read is missing for good.
            "control last": (write, details) =>
                write("ssv control positional", details),
            "options, empty title": (write, details) =>
                write({ details, title: "" }),
            "options, no title": (write, details) => write({ details }),
            "options, no title, second argument": (write, details) =>
                write({ details }, "ssv second"),
            "options, null title": (write, details) =>
                write({ details, title: null }),
            "options, undefined title": (write, details) =>
                write({ details, title: undefined }),
            "positional, empty title": (write, details) => write("", details),
            "positional, null title": (write, details) => write(null, details),
            "positional, undefined title": (write, details) =>
                write(undefined, details),
        };
        const sleep = (ms) => {
            const until = Date.now() + ms;
            while (Date.now() < until);
        };
        const clean = (text) =>
            typeof text === "string"
                ? text.replaceAll(marker, "<marker>").slice(0, 160)
                : text === null || text === undefined
                  ? "empty"
                  : `not text: ${typeof text}`;
        const read = (method) => {
            const like = `'%${marker} ${method} %'`;
            const byCase = {};
            const rows = query
                .runSuiteQL({
                    query: `SELECT sn.type AS t, sn.title AS title, sn.detail AS detail FROM scriptnote sn WHERE sn.title LIKE ${like} OR sn.detail LIKE ${like}`,
                })
                .asMappedResults();
            for (const row of rows) {
                const id =
                    /case\[(.+?)\]/.exec(
                        `${row.detail ?? ""} ${row.title ?? ""}`,
                    )?.[1] ?? "no case found";
                if (!byCase[id]) byCase[id] = [];
                byCase[id].push(row);
            }
            return byCase;
        };
        const runMethod = (method, deadline) => {
            const ids = Object.keys(FORMS);
            const sent = {};
            const calls = {};
            for (const id of ids) {
                sent[id] = `${marker} ${method} case[${id}]`;
                try {
                    FORMS[id]((...args) => log[method](...args), sent[id]);
                    calls[id] = "returned";
                } catch (e) {
                    calls[id] = `THROWS: ${e?.name}: ${clean(e?.message)}`;
                }
            }
            let rows = {};
            let readError;
            // Rows can arrive late: read until each returned call has one or time is up.
            for (;;) {
                try {
                    rows = read(method);
                    readError = undefined;
                } catch (e) {
                    readError = `THROWS: ${e?.name}: ${clean(e?.message)}`;
                }
                const waiting = ids.some(
                    (id) => calls[id] === "returned" && !rows[id],
                );
                if (!waiting || Date.now() + 1500 > deadline) break;
                sleep(1500);
            }
            const controlsRead = Boolean(
                rows["control first"] && rows["control last"],
            );
            const out = { cases: {}, controlsRead };
            if (readError) out.lastReadError = readError;
            for (const id of ids) {
                const found = rows[id] ?? [];
                out.cases[id] =
                    found.length > 0
                        ? found.map((row) => ({
                              details:
                                  row.detail === sent[id]
                                      ? "as sent"
                                      : clean(row.detail),
                              title: clean(row.title),
                              type: row.t,
                          }))
                        : calls[id] !== "returned"
                          ? `refused: ${calls[id]}`
                          : controlsRead
                            ? "not stored, though the call returned and both controls were read"
                            : "inconclusive: a control was not readable either";
            }
            out.rowsWithoutCase = Object.entries(rows)
                .filter(([id]) => !ids.includes(id))
                .flatMap(([, found]) =>
                    found.map((row) => ({
                        details: clean(row.detail),
                        title: clean(row.title),
                        type: row.t,
                    })),
                );
            return out;
        };
        // The slot gives the probe about 45 seconds, so the four methods share 32.
        ["audit", "debug", "error", "emergency"].forEach((method, index) => {
            try {
                result[method] = runMethod(
                    method,
                    started + (index + 1) * 8000,
                );
            } catch (e) {
                result[method] = `THROWS: ${e?.name}: ${clean(e?.message)}`;
            }
        });
        return result;
    },
}));
```

## Results

```json
{
    "audit": {
        "cases": {
            "control first": [
                {
                    "details": "as sent",
                    "title": "ssv control",
                    "type": "AUDIT"
                }
            ],
            "control last": [
                {
                    "details": "as sent",
                    "title": "ssv control positional",
                    "type": "AUDIT"
                }
            ],
            "options, empty title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "AUDIT"
                }
            ],
            "options, no title": [
                {
                    "details": "empty",
                    "title": "{\"details\":\"<marker> audit case[options, no title]\"}",
                    "type": "AUDIT"
                }
            ],
            "options, no title, second argument": [
                {
                    "details": "ssv second",
                    "title": "{\"details\":\"<marker> audit case[options, no title, second argument]\"}",
                    "type": "AUDIT"
                }
            ],
            "options, null title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "AUDIT"
                }
            ],
            "options, undefined title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "AUDIT"
                }
            ],
            "positional, empty title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "AUDIT"
                }
            ],
            "positional, null title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "AUDIT"
                }
            ],
            "positional, undefined title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "AUDIT"
                }
            ]
        },
        "controlsRead": true,
        "rowsWithoutCase": []
    },
    "debug": {
        "cases": {
            "control first": [
                {
                    "details": "as sent",
                    "title": "ssv control",
                    "type": "DEBUG"
                }
            ],
            "control last": [
                {
                    "details": "as sent",
                    "title": "ssv control positional",
                    "type": "DEBUG"
                }
            ],
            "options, empty title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "DEBUG"
                }
            ],
            "options, no title": [
                {
                    "details": "empty",
                    "title": "{\"details\":\"<marker> debug case[options, no title]\"}",
                    "type": "DEBUG"
                }
            ],
            "options, no title, second argument": [
                {
                    "details": "ssv second",
                    "title": "{\"details\":\"<marker> debug case[options, no title, second argument]\"}",
                    "type": "DEBUG"
                }
            ],
            "options, null title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "DEBUG"
                }
            ],
            "options, undefined title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "DEBUG"
                }
            ],
            "positional, empty title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "DEBUG"
                }
            ],
            "positional, null title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "DEBUG"
                }
            ],
            "positional, undefined title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "DEBUG"
                }
            ]
        },
        "controlsRead": true,
        "rowsWithoutCase": []
    },
    "emergency": {
        "cases": {
            "control first": [
                {
                    "details": "as sent",
                    "title": "ssv control",
                    "type": "EMERGENCY"
                }
            ],
            "control last": [
                {
                    "details": "as sent",
                    "title": "ssv control positional",
                    "type": "EMERGENCY"
                }
            ],
            "options, empty title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "EMERGENCY"
                }
            ],
            "options, no title": [
                {
                    "details": "empty",
                    "title": "{\"details\":\"<marker> emergency case[options, no title]\"}",
                    "type": "EMERGENCY"
                }
            ],
            "options, no title, second argument": [
                {
                    "details": "ssv second",
                    "title": "{\"details\":\"<marker> emergency case[options, no title, second argument]\"}",
                    "type": "EMERGENCY"
                }
            ],
            "options, null title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "EMERGENCY"
                }
            ],
            "options, undefined title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "EMERGENCY"
                }
            ],
            "positional, empty title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "EMERGENCY"
                }
            ],
            "positional, null title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "EMERGENCY"
                }
            ],
            "positional, undefined title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "EMERGENCY"
                }
            ]
        },
        "controlsRead": true,
        "rowsWithoutCase": []
    },
    "error": {
        "cases": {
            "control first": [
                {
                    "details": "as sent",
                    "title": "ssv control",
                    "type": "ERROR"
                }
            ],
            "control last": [
                {
                    "details": "as sent",
                    "title": "ssv control positional",
                    "type": "ERROR"
                }
            ],
            "options, empty title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "ERROR"
                }
            ],
            "options, no title": [
                {
                    "details": "empty",
                    "title": "{\"details\":\"<marker> error case[options, no title]\"}",
                    "type": "ERROR"
                }
            ],
            "options, no title, second argument": [
                {
                    "details": "ssv second",
                    "title": "{\"details\":\"<marker> error case[options, no title, second argument]\"}",
                    "type": "ERROR"
                }
            ],
            "options, null title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "ERROR"
                }
            ],
            "options, undefined title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "ERROR"
                }
            ],
            "positional, empty title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "ERROR"
                }
            ],
            "positional, null title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "ERROR"
                }
            ],
            "positional, undefined title": [
                {
                    "details": "as sent",
                    "title": "Untitled",
                    "type": "ERROR"
                }
            ]
        },
        "controlsRead": true,
        "rowsWithoutCase": []
    }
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
    "Suitelet": {
        "after": 960,
        "before": 1000
    }
}
```

## Explanation

`log.audit`, `log.debug`, `log.error` and `log.emergency` behave alike, and `log.audit` does in this Suitelet what it did in a RESTlet ([log-title-length](log-title-length.md)). Both controls were read for every method, and no row was left without a case.

- **An empty, `null` or `undefined` title** is stored as "Untitled" and the details are kept, in the options form and in the positional form.
- **No `title` key:** the options object is stored as JSON in the title and the details are empty.
- **No `title` key and a second argument** (`log.audit({ details }, "x")`): the options object is stored as JSON in the title, and the second argument becomes the details.

Oracle's [log.debug](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4430385329.html) page is right for an empty string and `null`, and wrong for a left-out title (C-050).

Not tested: client scripts, the other server script types, and a blank title with no details at all.

## Decision

[`requireLogTitle`](../../rules/requireLogTitle.md) reports the right cases, and both of its messages match what is stored, so neither changes. Its comment no longer calls the other methods and the positional form unverified (#317).
