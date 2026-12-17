# Rhino-only error properties and non-ISO `new Date` strings in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the verification runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/rhino-leftovers.js](../../../verification/probes/rhino-leftovers.js)
- **Contradictions settled:** none
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

```js
/**
 * Do Rhino-only behaviours that legacy 2.0 code may rely on survive in a 2.1
 * server script? Not on Oracle's differences page: candidates from the move
 * from Rhino (2.0) to GraalJS (2.1), listed as unverified in
 * docs/research/suitescript-2-0-vs-2-1.md ("Candidates outside Oracle's
 * list"). Reads the Rhino error properties on a caught engine error and on a
 * caught `SuiteScriptError`, and how `new Date` parses non-ISO strings.
 * Values are types or ISO strings, never a file name or line text.
 *
 * No rule or contradiction yet: a difference found here goes to #233.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
 */
define(["N/query"], (query) => ({
    run() {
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
        const caught = (fn) => {
            try {
                fn();
            } catch (e) {
                return e;
            }
            return undefined;
        };
        const rhinoProperties = (e) => ({
            columnNumber: typeof e.columnNumber,
            fileName: typeof e.fileName,
            javaException: typeof e.javaException,
            lineNumber: typeof e.lineNumber,
            rhinoException: typeof e.rhinoException,
            stack: Array.isArray(e.stack) ? "array" : typeof e.stack,
        });
        t("TypeError from the engine", () =>
            rhinoProperties(
                caught(() => {
                    const nothing = null;
                    return nothing.x;
                }),
            ),
        );
        t("new Error('m')", () => rhinoProperties(new Error("m")));
        t("SuiteScriptError from query.runSuiteQL", () =>
            rhinoProperties(
                caught(() =>
                    query.runSuiteQL({
                        query: "SELECT nothing FROM no_such_table",
                    }),
                ),
            ),
        );
        const parsed = (text) => {
            const date = new Date(text);
            return Number.isNaN(date.getTime())
                ? "Invalid Date"
                : date.toISOString();
        };
        for (const text of [
            "1/15/2025",
            "15/1/2025",
            "2025-01-15",
            "2025/01/15",
            "January 15, 2025",
            "15 Jan 2025",
            "Jan 15 2025 10:00:00 GMT",
        ]) {
            t(`new Date('${text}')`, () => parsed(text));
        }
        t("timezone offset in minutes on 2025-01-15", () =>
            new Date(Date.UTC(2025, 0, 15)).getTimezoneOffset(),
        );
        return result;
    },
}));
```

## Results

```json
{
    "SuiteScriptError from query.runSuiteQL": {
        "columnNumber": "undefined",
        "fileName": "undefined",
        "javaException": "undefined",
        "lineNumber": "undefined",
        "rhinoException": "undefined",
        "stack": "array"
    },
    "TypeError from the engine": {
        "columnNumber": "undefined",
        "fileName": "undefined",
        "javaException": "undefined",
        "lineNumber": "undefined",
        "rhinoException": "undefined",
        "stack": "string"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "new Date('1/15/2025')": "2025-01-15T08:00:00.000Z",
    "new Date('15 Jan 2025')": "2025-01-15T08:00:00.000Z",
    "new Date('15/1/2025')": "Invalid Date",
    "new Date('2025-01-15')": "2025-01-15T00:00:00.000Z",
    "new Date('2025/01/15')": "2025-01-15T08:00:00.000Z",
    "new Date('Jan 15 2025 10:00:00 GMT')": "2025-01-15T10:00:00.000Z",
    "new Date('January 15, 2025')": "2025-01-15T08:00:00.000Z",
    "new Error('m')": {
        "columnNumber": "undefined",
        "fileName": "undefined",
        "javaException": "undefined",
        "lineNumber": "undefined",
        "rhinoException": "undefined",
        "stack": "string"
    },
    "timezone offset in minutes on 2025-01-15": 480
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    }
}
```

## Explanation

These candidates are not on Oracle's list of 2.0/2.1 differences ("Candidates outside Oracle's list" in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)). In 2.1:

- `fileName`, `lineNumber`, `columnNumber`, `rhinoException` and `javaException` are `undefined` on an engine `TypeError`, a `new Error`, and a `SuiteScriptError` thrown by `N/query`. Legacy catch blocks that read them get `undefined`.
- `stack` is a string on native errors and an array on a `SuiteScriptError`.
- `new Date` parses `'1/15/2025'`, `'2025/01/15'`, `'15 Jan 2025'` and `'January 15, 2025'` as local midnight in the server's time zone (Pacific, offset 480 minutes in January), `'2025-01-15'` as UTC midnight, and rejects `'15/1/2025'` (Invalid Date).

The 2.0 side was not observed (the runner is 2.1), so these show what 2.1 does, not that it differs from 2.0.

## Decision

No rule in #239, whose ticket lists none for these. Reading a Rhino error property is always `undefined` in 2.1, so a future rule could report `e.lineNumber`, `e.fileName`, `e.rhinoException` and `e.javaException` without a 2.0 comparison; it is left for a later ticket.
