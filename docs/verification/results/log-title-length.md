# A log title over 99 characters is cut to 99, and a left-out title takes in the details

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-22
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet, `@NApiVersion 2.1` (the engine check reports 2.1)
- **Probe:** [verification/probes/log-title-length.js](../../../verification/probes/log-title-length.js)
- **Contradictions settled:** C-050
- **Issue:** [#310](https://github.com/nemchik/biome-plugin-suitescript/issues/310) (spec [#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305))

## Test

```js
/**
 * Is a log title over 99 characters cut off, refused or kept? Oracle's
 * `log.debug` page and the type definitions say "Maximum length is 99
 * characters" without saying what happens past it (#310). The same page says a
 * `null`, empty or left-out title shows as 'Untitled', which `requireLogTitle`
 * relies on (spec #305), so those three are read back too.
 *
 * Each case writes one row, then the probe reads the execution log
 * (`scriptnote`, see script-note-read) for what was stored. Rows are found by a
 * marker unique to the run in the title or the details, and matched to their
 * case by the details, so a changed title still finds its case, or by the title
 * when the details do not name one: the first run read a row for the left-out
 * title whose details held no marker. Every batch
 * writes a short-title control first and last, and re-reads for a while: a
 * missing row counts as "not stored" only when both controls are readable, and
 * is "inconclusive" otherwise. The batches are separate so that a title the log
 * cannot take cannot hide another batch's rows.
 *
 * It reports lengths, comparisons and the last characters of its own titles,
 * never another script's log text. It declares SuiteScript
 * (`ADMI_CUSTOMSCRIPT`), which reading `scriptnote` needs.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission ADMI_CUSTOMSCRIPT VIEW
 * @rule logRequireTitle
 */
define(["N/log", "N/query"], (log, query) => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        // Engine report: docs/verification/automation.md, "Engine report".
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

        const started = Date.now();
        const marker = `ssvtitle${started.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
        // Starts with the marker, so a cut title is still found, and ends in END,
        // so a cut shows.
        const title = (length) => {
            const padded = `${marker} ${"abcdefghij".repeat(length / 10 + 1)}`;
            return `${padded.slice(0, length - 3)}END`;
        };
        const options = (method, value) => ({
            title: value,
            write: (details) => log[method]({ details, title: value }),
        });
        const positional = (method, value) => ({
            title: value,
            write: (details) => log[method](value, details),
        });
        const control = () => options("audit", title(40));

        const sleep = (ms) => {
            const until = Date.now() + ms;
            while (Date.now() < until);
        };
        const rowsByCase = () => {
            const sql = `SELECT sn.type AS t, sn.title AS title, sn.detail AS detail FROM scriptnote sn WHERE sn.title LIKE '%${marker}%' OR sn.detail LIKE '%${marker}%'`;
            const out = {};
            for (const row of query
                .runSuiteQL({ query: sql })
                .asMappedResults()) {
                const pattern = /case\[(.+?)\]/;
                const found =
                    pattern.exec(row.detail || "") ||
                    pattern.exec(row.title || "");
                const id = found ? found[1] : "no case found";
                if (!out[id]) out[id] = [];
                out[id].push(row);
            }
            return out;
        };
        const clean = (text) =>
            typeof text === "string"
                ? text.replaceAll(marker, "<marker>").slice(0, 120)
                : String(text);
        const describe = (sent, row) => {
            const stored = row.title;
            if (typeof stored !== "string") {
                return { stored: stored === null ? "null" : typeof stored };
            }
            if (typeof sent !== "string" || sent === "") {
                // No title was sent, so what is stored is NetSuite's own word or this
                // probe's own arguments.
                return {
                    storedDetails: clean(row.detail),
                    storedTitle: clean(stored),
                    type: row.t,
                };
            }
            return {
                lastCharacters: stored.slice(-6),
                startsAsSent: sent.startsWith(stored),
                storedLength: stored.length,
                type: row.t,
            };
        };
        const verdict = (sent, call, rows, controlsRead) => {
            if (rows.length === 0) {
                if (call !== "returned") return "refused: the call threw";
                return controlsRead
                    ? "not stored, though the call returned and both controls were read"
                    : "inconclusive: a control was not readable either";
            }
            if (typeof sent !== "string" || sent === "") return "stored";
            const stored = rows[0].title;
            if (stored === sent) return "kept whole";
            if (typeof stored === "string" && sent.startsWith(stored)) {
                return `cut off at ${stored.length}`;
            }
            return "stored, changed";
        };

        const runBatch = (name, cases, deadline) => {
            const all = {
                [`${name}: control first`]: control(),
                ...cases,
                [`${name}: control last`]: control(),
            };
            const ids = Object.keys(all);
            const calls = {};
            for (const id of ids) {
                try {
                    all[id].write(`${marker} case[${id}]`);
                    calls[id] = "returned";
                } catch (e) {
                    calls[id] = `THROWS: ${e.name}: ${e.message}`;
                }
            }
            const wrote = Date.now();
            let rows = {};
            let reads = 0;
            let readError;
            // Rows can arrive late: read until every call that returned has one, or
            // the batch's time is up.
            for (;;) {
                reads += 1;
                try {
                    rows = rowsByCase();
                    readError = undefined;
                } catch (e) {
                    readError = `THROWS: ${e.name}: ${e.message}`;
                }
                const waiting = ids.some(
                    (id) => calls[id] === "returned" && !rows[id],
                );
                if (!waiting || Date.now() + 2000 > deadline) break;
                sleep(2000);
            }
            const waitedMs = Date.now() - wrote;
            const controlsRead = Boolean(
                rows[ids[0]] && rows[ids[ids.length - 1]],
            );
            const out = {
                controlsRead,
                reads,
                rowsWithoutCase: (rows["no case found"] || []).map((row) => ({
                    storedDetails: clean(row.detail),
                    storedTitle: clean(row.title),
                    type: row.t,
                })),
                waitedMs,
            };
            if (readError) out.lastReadError = readError;
            out.cases = {};
            for (const id of ids) {
                const sent = all[id].title;
                const found = rows[id] || [];
                out.cases[id] = {
                    call: calls[id],
                    rows: found.map((row) => describe(sent, row)),
                    sentLength:
                        typeof sent === "string" ? sent.length : String(sent),
                    verdict: verdict(sent, calls[id], found, controlsRead),
                };
            }
            return out;
        };

        // The slot gives the probe about 45 seconds, so the batches share 33.
        t("boundary", () =>
            runBatch(
                "boundary",
                {
                    "98 characters": options("audit", title(98)),
                    "99 characters": options("audit", title(99)),
                    "100 characters": options("audit", title(100)),
                    "101 characters": options("audit", title(101)),
                    "300 characters": options("audit", title(300)),
                },
                started + 11000,
            ),
        );
        t("call forms", () =>
            runBatch(
                "call forms",
                {
                    "debug, 300 characters": options("debug", title(300)),
                    "empty title": options("audit", ""),
                    "error, 300 characters": options("error", title(300)),
                    "no title": {
                        title: undefined,
                        write: (details) => log.audit({ details }),
                    },
                    "null title": options("audit", null),
                    "positional, 99 characters": positional("audit", title(99)),
                    "positional, 100 characters": positional(
                        "audit",
                        title(100),
                    ),
                    "positional, 300 characters": positional(
                        "audit",
                        title(300),
                    ),
                    "undefined title": options("audit", undefined),
                },
                started + 22000,
            ),
        );
        t("very long", () =>
            runBatch(
                "very long",
                {
                    "1000 characters": options("audit", title(1000)),
                    "5000 characters": options("audit", title(5000)),
                },
                started + 33000,
            ),
        );

        // A second measure of the stored length, by the database rather than from
        // the text SuiteQL returned.
        t("stored lengths by SuiteQL LENGTH", () => {
            if (Date.now() - started > 36000) return "skipped: out of time";
            const sql = `SELECT LENGTH(sn.title) AS n, COUNT(*) AS c FROM scriptnote sn WHERE sn.detail LIKE '%${marker}%' GROUP BY LENGTH(sn.title)`;
            return query
                .runSuiteQL({ query: sql })
                .asMappedResults()
                .map((row) => `${row.n}: ${row.c} row(s)`)
                .sort();
        });
        return result;
    },
}));
```

## Results

```json
{
    "boundary": {
        "cases": {
            "100 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcdEN",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 100,
                "verdict": "cut off at 99"
            },
            "101 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcdeE",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 101,
                "verdict": "cut off at 99"
            },
            "300 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcdef",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 300,
                "verdict": "cut off at 99"
            },
            "98 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "jabEND",
                        "startsAsSent": true,
                        "storedLength": 98,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 98,
                "verdict": "kept whole"
            },
            "99 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcEND",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 99,
                "verdict": "kept whole"
            },
            "boundary: control first": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "bcdEND",
                        "startsAsSent": true,
                        "storedLength": 40,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 40,
                "verdict": "kept whole"
            },
            "boundary: control last": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "bcdEND",
                        "startsAsSent": true,
                        "storedLength": 40,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 40,
                "verdict": "kept whole"
            }
        },
        "controlsRead": true,
        "reads": 1,
        "rowsWithoutCase": [],
        "waitedMs": 1024
    },
    "call forms": {
        "cases": {
            "call forms: control first": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "bcdEND",
                        "startsAsSent": true,
                        "storedLength": 40,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 40,
                "verdict": "kept whole"
            },
            "call forms: control last": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "bcdEND",
                        "startsAsSent": true,
                        "storedLength": 40,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 40,
                "verdict": "kept whole"
            },
            "debug, 300 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcdef",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "DEBUG"
                    }
                ],
                "sentLength": 300,
                "verdict": "cut off at 99"
            },
            "empty title": {
                "call": "returned",
                "rows": [
                    {
                        "storedDetails": "<marker> case[empty title]",
                        "storedTitle": "Untitled",
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 0,
                "verdict": "stored"
            },
            "error, 300 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcdef",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "ERROR"
                    }
                ],
                "sentLength": 300,
                "verdict": "cut off at 99"
            },
            "no title": {
                "call": "returned",
                "rows": [
                    {
                        "storedDetails": "null",
                        "storedTitle": "{\"details\":\"<marker> case[no title]\"}",
                        "type": "AUDIT"
                    }
                ],
                "sentLength": "undefined",
                "verdict": "stored"
            },
            "null title": {
                "call": "returned",
                "rows": [
                    {
                        "storedDetails": "<marker> case[null title]",
                        "storedTitle": "Untitled",
                        "type": "AUDIT"
                    }
                ],
                "sentLength": "null",
                "verdict": "stored"
            },
            "positional, 100 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcdEN",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 100,
                "verdict": "cut off at 99"
            },
            "positional, 300 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcdef",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 300,
                "verdict": "cut off at 99"
            },
            "positional, 99 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcEND",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 99,
                "verdict": "kept whole"
            },
            "undefined title": {
                "call": "returned",
                "rows": [
                    {
                        "storedDetails": "<marker> case[undefined title]",
                        "storedTitle": "Untitled",
                        "type": "AUDIT"
                    }
                ],
                "sentLength": "undefined",
                "verdict": "stored"
            }
        },
        "controlsRead": true,
        "reads": 1,
        "rowsWithoutCase": [],
        "waitedMs": 106
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "stored lengths by SuiteQL LENGTH": [
        "40: 6 row(s)",
        "8: 3 row(s)",
        "98: 1 row(s)",
        "99: 11 row(s)"
    ],
    "very long": {
        "cases": {
            "1000 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcdef",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 1000,
                "verdict": "cut off at 99"
            },
            "5000 characters": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "abcdef",
                        "startsAsSent": true,
                        "storedLength": 99,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 5000,
                "verdict": "cut off at 99"
            },
            "very long: control first": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "bcdEND",
                        "startsAsSent": true,
                        "storedLength": 40,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 40,
                "verdict": "kept whole"
            },
            "very long: control last": {
                "call": "returned",
                "rows": [
                    {
                        "lastCharacters": "bcdEND",
                        "startsAsSent": true,
                        "storedLength": 40,
                        "type": "AUDIT"
                    }
                ],
                "sentLength": 40,
                "verdict": "kept whole"
            }
        },
        "controlsRead": true,
        "reads": 1,
        "rowsWithoutCase": [],
        "waitedMs": 111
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
    "RESTlet host": {
        "after": 4960,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

- **Over 99 characters: cut off.** Titles of 98 and 99 characters are stored whole. Titles of 100, 101, 300, 1000 and 5000 characters are stored as their first 99 characters. The call returns without an error, and nothing marks the cut. `log.audit` was tested at every length, `log.debug` and `log.error` at 300 characters, and the positional form `log.audit(title, details)` at 99, 100 and 300. `LENGTH(title)` in SuiteQL agrees with the length of the text read back. Oracle's [log.debug](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4430385329.html) page and the type definitions give the 99-character maximum but not what happens past it.
- **Empty, `null` or `undefined` title: "Untitled".** The row keeps its details. This matches Oracle's page for the empty string and `null`.
- **No `title` key: the details end up in the title.** `log.audit({ details })` stores the options object as JSON in the title, `{"details":"..."}`, and leaves the details empty. A long value would presumably be cut at 99 characters with the title (not tested). Oracle's page says a left-out title shows as "Untitled", so it is wrong here (C-050). It looks as if NetSuite takes an object with no `title` key for the positional title; that reason is inferred, not tested.

Every case's row was found, and both controls of each batch were read on the first try, so no result depends on a row that had not arrived.

Two earlier runs the same day, with a version of the probe that matched rows by their details only, gave the same result for every case they shared with this one except the left-out title. They reported the no-title row as unmatched, which is why the probe now matches by title too.

Tested in a RESTlet only. The empty, `null`, `undefined` and left-out titles were tested with `log.audit` only. `log.emergency`, client scripts and the other server script types were not tested, nor was the positional form without a title. Later (#317): [log-blank-title](log-blank-title.md) tested the blank and left-out titles with all four methods, in both call forms, in a Suitelet, with the same result.

## Decision

No rule changed here. For `requireLogTitle` (#305): reporting an empty or `null` title is right, since each shows as "Untitled", and a literal `undefined` does the same. A left-out title is worse than the 1.x rule's comment says: the entry's details are empty, and its title is the options as JSON (seen with `log.audit`; the other methods are assumed to do the same). The rule's message and comment should say so.

There is no `log-title-length.expect.json`: the wait times change on every run, and the drift check compares the whole output.
