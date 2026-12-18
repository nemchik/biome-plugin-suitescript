# Promise APIs of `N/action`, `N/dataset`, `N/documentCapture`, `N/machineTranslation` and `N/currentRecord` in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner), a writing probe (`@writes`)
- **Script type:** RESTlet
- **Probe:** [verification/probes/server-promises-other-modules.js](../../../verification/probes/server-promises-other-modules.js)
- **Contradictions settled:** C-043
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's "Promises in SuiteScript 2.1 Server Scripts" says server-side promises work only in `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and that other modules' promise APIs "result in an error" (C-043). [server-promises-record](server-promises-record.md) and [server-promises-modules](server-promises-modules.md) showed the list is incomplete (`N/record` and `N/email` work) and that `N/file` and `N/render` have no `.promise` member, so calling one throws a `TypeError`. These five modules were the ones left whose functions carry `.promise` in the type definitions, so the rule reported them on Oracle's page alone. For each function with a `.promise` member the probe calls the promise form and the synchronous form with the same arguments and compares how each ended. Nothing is written or spent: calls that would act or spend get an empty options object, so both forms should fail on the missing argument.

## Test

```js
/**
 * Do the promise APIs of `N/action`, `N/dataset`, `N/documentCapture`,
 * `N/machineTranslation` and `N/currentRecord` work in a 2.1 server script?
 * Oracle's "Promises in SuiteScript 2.1 Server Scripts" lists only `N/dataStore`,
 * `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and
 * says other modules' promise APIs result in an error; the list proved
 * incomplete (C-043: `N/record` and `N/email` work, `N/file` and `N/render` have
 * no `.promise`). These five are the modules left whose functions carry a
 * `.promise` member in the type definitions. When this probe was written,
 * `noServerPromiseUnsupported` reported them on Oracle's page alone; it now
 * reports a `<module>.<function>.promise(...)` in a server script only where
 * the server has no such member (the list server-promise-members reads).
 *
 * For each function with a `.promise` member it reports whether the member
 * exists, then calls the promise form and the synchronous form with the same
 * arguments and records how each ended (resolved, rejected, threw). Nothing is
 * written or spent:
 *
 * - read calls get valid arguments: `action.find` and `action.get` (approve)
 *   on sales orders, `dataset.describe` and `dataset.load` on the first dataset
 *   `dataset.list()` gives (its id is never returned), and
 *   `documentCapture.getRemainingConcurrency` and `getRemainingFreeUsage`;
 * - calls that would act or spend (`action.execute`, `documentToText`,
 *   `documentToStructure`, `translate`) get an empty options object, so both
 *   forms should fail on the missing argument: the same argument error from the
 *   promise means it reached the implementation; a TypeError or an
 *   "unsupported" error means it did not;
 * - `dataset.describe` and `dataset.load` also run with an id that does not
 *   exist, for the same comparison when no dataset can be read;
 * - `currentRecord.get` (a client module) is called with no arguments.
 *
 * Each module is loaded with its own `require` inside `run()`, never as a
 * `define` dependency, so a module the account lacks is reported rather than
 * stopping the host from loading. It also lists every function of each module
 * that carries a `.promise` member at run time.
 *
 * A writing probe only because the package classes `N/action`,
 * `N/documentCapture` and `N/machineTranslation` as writing modules (package
 * guide, Modules); it writes nothing. `TRAN_SALESORD` is for the action lookups
 * on sales orders. No permission is declared for the datasets: SDF refused
 * `REPO_ANALYTICS` (SuiteAnalytics Workbook) at VIEW ("Invalid permlevel
 * reference key VIEW for permkey REPO_ANALYTICS"), so a dataset call may fail
 * on permission; both forms then still meet the same call. It returns plain
 * values only: never a record, a dataset id or a document.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission TRAN_SALESORD VIEW
 * @rule noServerPromiseUnsupported
 * @contradiction C-043
 */
define([], () => ({
    async run() {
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
        } catch (e) {
            result.engine = `THROWS: ${e.name}: ${e.message}`;
        }

        // Loads a module with the given require; gives the module or undefined,
        // and records how the load went under `<label>.loaded`.
        const load = (label, requireIt) => {
            const out = { loaded: "neither, before require returned" };
            result[label] = out;
            let module;
            try {
                requireIt(
                    (m) => {
                        out.loaded = "success";
                        module = m;
                    },
                    (e) => {
                        out.loaded = `error: ${e?.name}: ${e?.message}`;
                    },
                );
            } catch (e) {
                out.loaded = `THROWS: ${e.name}: ${e.message}`;
            }
            if (module) {
                try {
                    out["with .promise"] = Object.keys(module)
                        .filter(
                            (key) => typeof module[key]?.promise === "function",
                        )
                        .sort();
                } catch (e) {
                    out["with .promise"] = `THROWS: ${e.name}: ${e.message}`;
                }
            }
            return module;
        };

        const describeError = (e) => `${e?.name}: ${e?.message}`;
        // Calls `owner[name]` and `owner[name].promise` with the same options and
        // records both outcomes under `<label>.<case>`.
        const pair = async (
            label,
            owner,
            name,
            caseName,
            options,
            describe,
        ) => {
            const out = {};
            result[label][caseName] = out;
            const fn = owner[name];
            out.typeofPromise = typeof fn?.promise;
            if (typeof fn?.promise === "function") {
                let promise;
                try {
                    promise =
                        options === undefined
                            ? fn.promise()
                            : fn.promise(options);
                } catch (e) {
                    out.promise = `THROWS: ${describeError(e)}`;
                }
                if (!out.promise) {
                    if (!promise || typeof promise.then !== "function") {
                        out.promise = `returned ${typeof promise}, not a Promise`;
                    } else {
                        try {
                            out.promise = { resolved: describe(await promise) };
                        } catch (e) {
                            out.promise = `REJECTS: ${describeError(e)}`;
                        }
                    }
                }
            }
            try {
                const value =
                    options === undefined
                        ? owner[name]()
                        : owner[name](options);
                out.sync = { returned: describe(value) };
            } catch (e) {
                out.sync = `THROWS: ${describeError(e)}`;
            }
        };
        const kind = (value) =>
            value === null
                ? "null"
                : Array.isArray(value)
                  ? "array"
                  : typeof value;

        // N/action
        const action = load("N/action", (ok, fail) =>
            require(["N/action"], ok, fail),
        );
        if (action) {
            await pair(
                "N/action",
                action,
                "find",
                "find salesorder",
                { recordType: "salesorder" },
                (value) =>
                    value && typeof value === "object"
                        ? { actions: Object.keys(value).sort() }
                        : kind(value),
            );
            await pair(
                "N/action",
                action,
                "get",
                "get salesorder approve",
                { id: "approve", recordType: "salesorder" },
                (value) => ({
                    execute: typeof value?.execute,
                    id: value?.id === "approve" ? "approve" : kind(value?.id),
                }),
            );
            await pair("N/action", action, "execute", "execute {}", {}, kind);
        }

        // N/dataset
        const dataset = load("N/dataset", (ok, fail) =>
            require(["N/dataset"], ok, fail),
        );
        if (dataset) {
            let firstId;
            try {
                const list = dataset.list();
                result["N/dataset"].list = `${kind(list)} of ${list?.length}`;
                firstId = list?.[0]?.id;
            } catch (e) {
                result["N/dataset"].list = `THROWS: ${describeError(e)}`;
            }
            const describeDataset = (value) => ({
                columns: kind(value?.columns),
                run: typeof value?.run,
                type: kind(value),
            });
            const describeDescribe = (value) =>
                Array.isArray(value) ? `array of ${value.length}` : kind(value);
            if (firstId) {
                await pair(
                    "N/dataset",
                    dataset,
                    "describe",
                    "describe first dataset",
                    { id: firstId },
                    describeDescribe,
                );
                await pair(
                    "N/dataset",
                    dataset,
                    "load",
                    "load first dataset",
                    { id: firstId },
                    describeDataset,
                );
            } else {
                result["N/dataset"]["first dataset"] = "none listed";
            }
            await pair(
                "N/dataset",
                dataset,
                "describe",
                "describe missing id",
                { id: "custdataset_bps9_does_not_exist" },
                describeDescribe,
            );
            await pair(
                "N/dataset",
                dataset,
                "load",
                "load missing id",
                { id: "custdataset_bps9_does_not_exist" },
                describeDataset,
            );
        }

        // N/documentCapture
        const capture = load("N/documentCapture", (ok, fail) =>
            require(["N/documentCapture"], ok, fail),
        );
        if (capture) {
            await pair(
                "N/documentCapture",
                capture,
                "getRemainingConcurrency",
                "getRemainingConcurrency()",
                undefined,
                kind,
            );
            await pair(
                "N/documentCapture",
                capture,
                "getRemainingFreeUsage",
                "getRemainingFreeUsage()",
                undefined,
                kind,
            );
            await pair(
                "N/documentCapture",
                capture,
                "documentToText",
                "documentToText {}",
                {},
                kind,
            );
            await pair(
                "N/documentCapture",
                capture,
                "documentToStructure",
                "documentToStructure {}",
                {},
                kind,
            );
        }

        // N/machineTranslation
        const translation = load("N/machineTranslation", (ok, fail) =>
            require(["N/machineTranslation"], ok, fail),
        );
        if (translation) {
            await pair(
                "N/machineTranslation",
                translation,
                "translate",
                "translate {}",
                {},
                kind,
            );
        }

        // N/currentRecord (a client module)
        const current = load("N/currentRecord", (ok, fail) =>
            require(["N/currentRecord"], ok, fail),
        );
        if (current) {
            await pair(
                "N/currentRecord",
                current,
                "get",
                "get()",
                undefined,
                (value) => ({
                    getValue: typeof value?.getValue,
                    type: kind(value),
                }),
            );
        }
        return result;
    },
}));
```

## Results

```json
{
    "N/action": {
        "execute {}": {
            "promise": "REJECTS: SSS_MISSING_REQD_ARGUMENT: action.execute: Missing a required argument: recordType",
            "sync": "THROWS: SSS_MISSING_REQD_ARGUMENT: action.execute: Missing a required argument: recordType",
            "typeofPromise": "function"
        },
        "find salesorder": {
            "promise": {
                "resolved": {
                    "actions": [
                        "allocatesalesorder",
                        "approve",
                        "closeremaining"
                    ]
                }
            },
            "sync": {
                "returned": {
                    "actions": [
                        "allocatesalesorder",
                        "approve",
                        "closeremaining"
                    ]
                }
            },
            "typeofPromise": "function"
        },
        "get salesorder approve": {
            "promise": {
                "resolved": {
                    "execute": "function",
                    "id": "approve"
                }
            },
            "sync": {
                "returned": {
                    "execute": "function",
                    "id": "approve"
                }
            },
            "typeofPromise": "function"
        },
        "loaded": "success",
        "with .promise": ["execute", "find", "get"]
    },
    "N/currentRecord": {
        "get()": {
            "promise": {
                "resolved": {
                    "getValue": "undefined",
                    "type": "undefined"
                }
            },
            "sync": {
                "returned": {
                    "getValue": "undefined",
                    "type": "undefined"
                }
            },
            "typeofPromise": "function"
        },
        "loaded": "success",
        "with .promise": ["get"]
    },
    "N/dataset": {
        "describe first dataset": {
            "promise": "REJECTS: UNABLE_TO_LOAD_DATASET: Unable to load dataset '<DATASET>'",
            "sync": "THROWS: UNABLE_TO_LOAD_DATASET: Unable to load dataset '<DATASET>'",
            "typeofPromise": "function"
        },
        "describe missing id": {
            "promise": "REJECTS: UNABLE_TO_LOAD_DATASET: Unable to load dataset 'custdataset_bps9_does_not_exist'",
            "sync": "THROWS: UNABLE_TO_LOAD_DATASET: Unable to load dataset 'custdataset_bps9_does_not_exist'",
            "typeofPromise": "function"
        },
        "list": "array of 16",
        "load first dataset": {
            "promise": "REJECTS: UNABLE_TO_LOAD_DATASET: Unable to load dataset '<DATASET>'",
            "sync": "THROWS: UNABLE_TO_LOAD_DATASET: Unable to load dataset '<DATASET>'",
            "typeofPromise": "function"
        },
        "load missing id": {
            "promise": "REJECTS: UNABLE_TO_LOAD_DATASET: Unable to load dataset 'custdataset_bps9_does_not_exist'",
            "sync": "THROWS: UNABLE_TO_LOAD_DATASET: Unable to load dataset 'custdataset_bps9_does_not_exist'",
            "typeofPromise": "function"
        },
        "loaded": "success",
        "with .promise": ["describe", "list", "listPaged", "load"]
    },
    "N/documentCapture": {
        "documentToStructure {}": {
            "promise": "REJECTS: SSS_MISSING_REQD_ARGUMENT: documentCapture.documentToStructure: Missing a required argument: options.file",
            "sync": "THROWS: SSS_MISSING_REQD_ARGUMENT: documentCapture.documentToStructure: Missing a required argument: options.file",
            "typeofPromise": "function"
        },
        "documentToText {}": {
            "promise": "REJECTS: SSS_MISSING_REQD_ARGUMENT: documentCapture.documentToText: Missing a required argument: options.file",
            "sync": "THROWS: SSS_MISSING_REQD_ARGUMENT: documentCapture.documentToText: Missing a required argument: options.file",
            "typeofPromise": "function"
        },
        "getRemainingConcurrency()": {
            "promise": {
                "resolved": "number"
            },
            "sync": {
                "returned": "number"
            },
            "typeofPromise": "function"
        },
        "getRemainingFreeUsage()": {
            "promise": {
                "resolved": "number"
            },
            "sync": {
                "returned": "number"
            },
            "typeofPromise": "function"
        },
        "loaded": "success",
        "with .promise": [
            "documentToStructure",
            "documentToText",
            "getRemainingConcurrency",
            "getRemainingFreeUsage",
            "parseResult"
        ]
    },
    "N/machineTranslation": {
        "loaded": "success",
        "translate {}": {
            "promise": "REJECTS: SSS_MISSING_REQD_ARGUMENT: machineTranslation.translate: Missing a required argument: options.targetLanguage",
            "sync": "THROWS: SSS_MISSING_REQD_ARGUMENT: machineTranslation.translate: Missing a required argument: options.targetLanguage",
            "typeofPromise": "function"
        },
        "with .promise": ["translate"]
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "TRAN_SALESORD": "VIEW"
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
        "after": 4866,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

In every case the promise form reached the same implementation as the synchronous call: it resolved to what the synchronous call returned, or rejected with exactly the error it threw. None threw a `TypeError` or an "unsupported" error.

- **`N/action`**: `find` and `get` (approve, on sales orders) resolved to the same values as the synchronous calls; `execute({})` rejected with `SSS_MISSING_REQD_ARGUMENT` (`recordType`), as the synchronous form threw.
- **`N/dataset`**: `list()` returned an array (16 datasets). `describe` and `load` rejected exactly as the synchronous forms threw, `UNABLE_TO_LOAD_DATASET`, for the first listed dataset and for a missing id alike. The execution role held no SuiteAnalytics Workbook permission (SDF refused `REPO_ANALYTICS` at `VIEW`, `automation.md` lesson 29), which presumably is why an existing dataset could not be loaded. The probe never returns the id, but the error message carries it, so it is shown here as `<DATASET>`.
- **`N/documentCapture`**: `getRemainingConcurrency` and `getRemainingFreeUsage` resolved to numbers, as the synchronous forms returned; `documentToText({})` and `documentToStructure({})` rejected with the synchronous `SSS_MISSING_REQD_ARGUMENT` (`options.file`).
- **`N/machineTranslation`**: `translate({})` rejected with the synchronous `SSS_MISSING_REQD_ARGUMENT` (`options.targetLanguage`).
- **`N/currentRecord`** (a client module): `get()` resolved to the same value the synchronous call returned, which has no `getValue` on the server.

So Oracle's "results in an error" does not hold for these modules: where the server has a `.promise` member, it works as the synchronous call does. The functions with a member are those [server-promise-members](server-promise-members.md) lists.

The probe has no expected output: the dataset count and the first dataset's id are the account's own.

## Decision

- C-043: Oracle's list is wrong for these five modules as well; with [server-promise-members](server-promise-members.md) the platform decides by whether the member exists.
- `noServerPromiseUnsupported` no longer reports these modules' promise members (see [server-promise-members](server-promise-members.md) for the inverted rule).
