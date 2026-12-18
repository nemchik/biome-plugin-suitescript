# Promise APIs of modules Oracle does not list, in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the verification runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/server-promises.js](../../../verification/probes/server-promises.js)
- **Contradictions settled:** none
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

```js
/**
 * Which modules' promise APIs work in a 2.1 server script? Oracle's 2.0/2.1
 * differences page says server-side promises work only with `N/dataStore`,
 * `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`,
 * and other modules' promise APIs throw (D-13 in
 * docs/research/suitescript-2-0-vs-2-1.md). This calls two listed modules'
 * and two of `N/record`'s, which is not listed. The runner's role has no
 * record permission, so an `N/record` promise that works rejects with
 * `INSUFFICIENT_PERMISSION` (or a missing-record error), while one that is
 * unsupported throws or rejects with another error: the error's name tells
 * them apart. Nothing is saved.
 *
 * Every Promise here settles or the call throws synchronously; a Promise that
 * never settles would fail the whole probe with HTTP 400 (package guide).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noServerPromiseUnsupported
 */
define(["N/query", "N/record", "N/search"], (query, record, search) => ({
    run() {
        const result = {};
        try {
            result.engine = {
                graal: typeof Graal,
                guess:
                    typeof Object.prototype.toSource === "function"
                        ? "2.0"
                        : typeof Promise === "function"
                          ? "2.1"
                          : "unknown",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            };
            result.typeof = {
                "query.runSuiteQL.promise": typeof query.runSuiteQL.promise,
                "record.create.promise": typeof record.create.promise,
                "record.load.promise": typeof record.load.promise,
                "search.create.promise": typeof search.create.promise,
            };
        } catch (e) {
            result.typeof = `THROWS: ${e.name}: ${e.message}`;
        }
        // Starts one call and describes how it ended, as a Promise that always settles.
        const settle = (key, start, describe) => {
            let promise;
            try {
                promise = start();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
                return Promise.resolve();
            }
            if (!promise || typeof promise.then !== "function") {
                result[key] = `returned ${typeof promise}, not a Promise`;
                return Promise.resolve();
            }
            return promise.then(
                (value) => {
                    try {
                        result[key] = { resolved: describe(value) };
                    } catch (e) {
                        result[key] = `resolved, describing THROWS: ${e.name}`;
                    }
                },
                (e) => {
                    result[key] = `REJECTS: ${e?.name}: ${e?.message}`;
                },
            );
        };
        return Promise.all([
            settle(
                "query.runSuiteQL.promise (listed)",
                () =>
                    query.runSuiteQL.promise({
                        query: "SELECT 1 AS n FROM DUAL",
                    }),
                (set) => set.asMappedResults(),
            ),
            settle(
                "search.create.promise (listed)",
                () =>
                    search.create.promise({
                        columns: ["internalid"],
                        type: "customer",
                    }),
                (s) => typeof s.run,
            ),
            settle(
                "record.load.promise (not listed)",
                () => record.load.promise({ id: 1, type: "customer" }),
                (r) => typeof r.getValue,
            ),
            settle(
                "record.create.promise (not listed)",
                () => record.create.promise({ type: "customer" }),
                (r) => typeof r.getValue,
            ),
        ]).then(() => result);
    },
}));
```

## Results

```json
{
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "query.runSuiteQL.promise (listed)": {
        "resolved": [
            {
                "n": 1
            }
        ]
    },
    "record.create.promise (not listed)": "REJECTS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Customers' permission to access this page. Please contact your account administrator.",
    "record.load.promise (not listed)": "REJECTS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Customers' permission to access this page. Please contact your account administrator.",
    "search.create.promise (listed)": {
        "resolved": "function"
    },
    "typeof": {
        "query.runSuiteQL.promise": "function",
        "record.create.promise": "function",
        "record.load.promise": "function",
        "search.create.promise": "function"
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4980,
        "before": 5000
    }
}
```

## Explanation

Oracle's [Promises in SuiteScript 2.1 Server Scripts](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_24165317531.html) says server-side promises work only in `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and that "Using Promises with unsupported module APIs results in an error" (D-13 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)).

The listed modules work: `query.runSuiteQL.promise` and `search.create.promise` resolve. `N/record` is not listed, yet `record.load.promise` and `record.create.promise` exist, do not throw when called, and return a Promise that rejects with `INSUFFICIENT_PERMISSION` for Customers: the same error the synchronous call gives a role without that permission. So the unlisted promise APIs run as far as the permission check; Oracle's "results in an error" is not reproduced for `N/record`. What is not shown is a resolved `N/record` promise: the runner's role has no record permission. A writing probe calling `record.create.promise` on the scratch record type (whose permission a writing probe holds) would show it.

## Decision

Settled since (#192): [server-promises-record](server-promises-record.md) shows `N/record` promises resolving with a record type the role may write, so `noServerPromiseUnsupported` exempts `N/record` and stays `error` (maintainer decision); C-043 records the incomplete module list. The original open question follows.

Open, for the maintainer: `noServerPromiseUnsupported` (from #233a, not this ticket) reports `error` because the call throws, which this result contradicts. Its comment now cites this page and says so; its level and preset are unchanged until the maintainer decides. Suggested default: make it `warn` in `all` (Oracle documents the support as limited to those modules, which is a statement of support, not "must"), and add the writing probe above to settle whether the promise resolves.
