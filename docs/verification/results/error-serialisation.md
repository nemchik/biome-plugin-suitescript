# What `JSON.stringify` keeps of an error

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/error-serialisation.js](../../../verification/probes/error-serialisation.js)
- **Contradictions settled:** none
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * What does `JSON.stringify` keep of an error in a 2.1 server script, and does
 * the serialised text carry the stack? `noStackInResponse` reports a
 * serialised error (`JSON.stringify(e)` or the bare error) written to a
 * response only if it carries the stack (spec #192, user story 83). Oracle's
 * 2.0/2.1 differences page says 2.1 drops `message` from a native `Error`
 * created with an argument and keeps one assigned afterwards (D-02 in
 * docs/research/suitescript-2-0-vs-2-1.md). The type definitions repository
 * described a `SuiteScriptError`'s shape (it has `toJSON`) but not what it
 * serialises to (notes from #224).
 *
 * Output is shapes only: key names, types and counts, never the stack text,
 * which can name script files.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noStackInResponse
 */
define(["N/error", "N/query", "N/record"], (error, query, record) => ({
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
        const stackShape = (stack) => {
            if (stack === undefined) return "absent";
            if (Array.isArray(stack)) {
                return {
                    isArray: true,
                    length: stack.length,
                    lines: stack.join("\n").split("\n").length,
                };
            }
            if (typeof stack === "string") {
                return { lines: stack.split("\n").length, typeof: "string" };
            }
            return { typeof: typeof stack };
        };
        // What JSON.stringify keeps, without the values.
        const serialised = (e) => {
            const text = JSON.stringify(e);
            if (text === undefined) return { text: "undefined" };
            const parsed = JSON.parse(text);
            if (parsed === null || typeof parsed !== "object") {
                return { typeof: typeof parsed };
            }
            return {
                keys: Object.keys(parsed).sort(),
                messageKept: typeof parsed.message === "string",
                stack: stackShape(parsed.stack),
                stackInCause:
                    parsed.cause !== null &&
                    typeof parsed.cause === "object" &&
                    ("stack" in parsed.cause || "stackTrace" in parsed.cause),
            };
        };
        const describe = (e) => ({
            hasToJSON: typeof e?.toJSON === "function",
            instanceOfError: e instanceof Error,
            name: e?.name,
            ownStack: stackShape(e?.stack),
            serialised: serialised(e),
            serialisedInAnObject: serialised({ error: e }).keys,
            type: e?.type,
        });

        t("new Error('m')", () => describe(new Error("m")));
        t("new Error() then message assigned", () => {
            const e = new Error();
            e.message = "m";
            return describe(e);
        });
        t("TypeError from the engine", () =>
            describe(
                caught(() => {
                    const nothing = null;
                    return nothing.x;
                }),
            ),
        );
        t("error.create", () =>
            describe(error.create({ message: "m", name: "SSV_PROBE" })),
        );
        t("SuiteScriptError from query.runSuiteQL", () =>
            describe(
                caught(() =>
                    query.runSuiteQL({
                        query: "SELECT nothing FROM no_such_table",
                    }),
                ),
            ),
        );
        t("SuiteScriptError from record.load", () =>
            describe(
                caught(() => record.load({ id: 0, type: "no_such_type" })),
            ),
        );
        return result;
    },
}));
```

## Results

```json
{
    "SuiteScriptError from query.runSuiteQL": {
        "hasToJSON": true,
        "instanceOfError": false,
        "name": "INVALID_SEARCH_TYPE",
        "ownStack": {
            "isArray": true,
            "length": 1,
            "lines": 7
        },
        "serialised": {
            "keys": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "messageKept": true,
            "stack": {
                "isArray": true,
                "length": 1,
                "lines": 7
            },
            "stackInCause": true
        },
        "serialisedInAnObject": ["error"],
        "type": "error.SuiteScriptError"
    },
    "SuiteScriptError from record.load": {
        "hasToJSON": true,
        "instanceOfError": false,
        "name": "INVALID_RCRD_TYPE",
        "ownStack": {
            "isArray": true,
            "length": 1,
            "lines": 11
        },
        "serialised": {
            "keys": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "messageKept": true,
            "stack": {
                "isArray": true,
                "length": 1,
                "lines": 11
            },
            "stackInCause": true
        },
        "serialisedInAnObject": ["error"],
        "type": "error.SuiteScriptError"
    },
    "TypeError from the engine": {
        "hasToJSON": false,
        "instanceOfError": true,
        "name": "TypeError",
        "ownStack": {
            "lines": 7,
            "typeof": "string"
        },
        "serialised": {
            "keys": [],
            "messageKept": false,
            "stack": "absent",
            "stackInCause": false
        },
        "serialisedInAnObject": ["error"]
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "error.create": {
        "hasToJSON": true,
        "instanceOfError": false,
        "name": "SSV_PROBE",
        "ownStack": {
            "isArray": true,
            "length": 5,
            "lines": 5
        },
        "serialised": {
            "keys": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "messageKept": true,
            "stack": {
                "isArray": true,
                "length": 5,
                "lines": 5
            },
            "stackInCause": false
        },
        "serialisedInAnObject": ["error"],
        "type": "error.SuiteScriptError"
    },
    "new Error('m')": {
        "hasToJSON": false,
        "instanceOfError": true,
        "name": "Error",
        "ownStack": {
            "lines": 5,
            "typeof": "string"
        },
        "serialised": {
            "keys": [],
            "messageKept": false,
            "stack": "absent",
            "stackInCause": false
        },
        "serialisedInAnObject": ["error"]
    },
    "new Error() then message assigned": {
        "hasToJSON": false,
        "instanceOfError": true,
        "name": "Error",
        "ownStack": {
            "lines": 5,
            "typeof": "string"
        },
        "serialised": {
            "keys": ["message"],
            "messageKept": true,
            "stack": "absent",
            "stackInCause": false
        },
        "serialisedInAnObject": ["error"]
    }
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

A `SuiteScriptError` serialises with its stack. Whether it comes from `error.create`, `record.load` or `query.runSuiteQL`, `JSON.stringify(e)` keeps `cause`, `id`, `message`, `name`, `notifyOff`, `stack`, `type` and `userFacing`. `stack` is an array: one entry of 7 to 11 lines for a platform error, 5 entries for `error.create`. For a platform error the stack is also inside `cause`. Such an error has `toJSON`, and `instanceof Error` is false.

A native error does not. `new Error('m')` and an engine `TypeError` serialise to `{}`: no message and no stack. An `Error` whose `message` is assigned after construction serialises to `{ message }` only. That confirms Oracle's 2.0/2.1 differences page on the dropped message (D-02 in `docs/research/suitescript-2-0-vs-2-1.md`), but not its claim that an assigned message "remains non-enumerable": here it was serialised.

A `catch` can see either kind, and NetSuite's own calls throw `SuiteScriptError`s, so `JSON.stringify(e)` of a caught error sends the stack in the common case.

## Decision

`noStackInResponse` now also reports `JSON.stringify(e)` of a caught value inside `response.write`/`writeLine` arguments, or returned from a RESTlet entry point, at the rule's existing level and preset (spec #192, user story 83). A bare error passed to `write` is not reported: what `write` does with an object was not tested. `noErrorStringify` and D-02 belong to the 2.0/2.1 differences work (#239); this page is evidence for it, and this ticket does not change that rule. The 1.0 review later cited this page in `noErrorStringify`'s comment and verifications: what it reports does not change.
