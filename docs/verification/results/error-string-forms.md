# A NetSuite error turned into a string carries its stack in a RESTlet, a plain error does not

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/error-string-forms.js](../../../verification/probes/error-string-forms.js)
- **Contradictions settled:** none
- **Issue:** [#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317) (spec [#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305))

## Test

```js
/**
 * Does the string form of a caught error carry its stack in a RESTlet, as it
 * does in a Suitelet (suitelet-write-error)? `noStackInResponse` reports
 * `String(e)`, `${e}` and `"..." + e` when they are written to a response, but
 * not when a RESTlet entry point returns them, because that was unverified. Only
 * `String(e)` was run in the Suitelet, so all three are run here, with
 * `e.toString()`, on two platform errors, one made with `error.create` and two
 * native errors.
 *
 * Output is shapes only: lengths, key names and whether a stack is there, never
 * the text, which names script files.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noStackInResponse
 */
define(["N/error", "N/query", "N/search"], (error, query, search) => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e?.name}: ${e?.message}`;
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
        const FORMS = {
            // biome-ignore lint/style/useTemplate: the `+` form is what is tested.
            "'' + e": (e) => "" + e,
            "`${e}`": (e) => `${e}`,
            "e.toString()": (e) => e.toString(),
            "String(e)": (e) => String(e),
        };
        const shape = (text) => {
            if (typeof text !== "string") return `not a string: ${typeof text}`;
            const out = {
                length: text.length,
                "names a script file": /\.js\b/.test(text),
            };
            try {
                const parsed = JSON.parse(text);
                out.json =
                    parsed && typeof parsed === "object"
                        ? Object.keys(parsed).sort()
                        : typeof parsed;
                out["has a stack"] = Boolean(
                    parsed?.stack?.length || parsed?.cause?.stackTrace,
                );
            } catch (_e) {
                out.json = "not JSON";
                out["has a stack"] = /\n\s*at /.test(text);
            }
            return out;
        };
        /** Catches what `fn` throws and describes each string form of it. */
        const describe = (fn) => {
            let caught;
            let threw = false;
            try {
                fn();
            } catch (e) {
                caught = e;
                threw = true;
            }
            if (!threw) return "nothing was thrown";
            const out = { name: caught?.name };
            for (const [form, toText] of Object.entries(FORMS)) {
                try {
                    out[form] = shape(toText(caught));
                } catch (e) {
                    out[form] = `THROWS: ${e?.name}: ${e?.message}`;
                }
            }
            return out;
        };
        t("platform error from search.create", () =>
            describe(() =>
                search.create({ type: "customrecord_ssv_probe_missing_type" }),
            ),
        );
        t("platform error from query.runSuiteQL", () =>
            describe(() =>
                query.runSuiteQL({
                    query: "SELECT nothing FROM no_such_table",
                }),
            ),
        );
        t("error.create", () =>
            describe(() => {
                throw error.create({ message: "m", name: "SSV_PROBE" });
            }),
        );
        t("new Error", () =>
            describe(() => {
                throw new Error("m");
            }),
        );
        t("TypeError from the engine", () =>
            describe(() => {
                const nothing = null;
                return nothing.x;
            }),
        );
        return result;
    },
}));
```

## Results

```json
{
    "TypeError from the engine": {
        "'' + e": {
            "has a stack": false,
            "json": "not JSON",
            "length": 43,
            "names a script file": false
        },
        "String(e)": {
            "has a stack": false,
            "json": "not JSON",
            "length": 43,
            "names a script file": false
        },
        "`${e}`": {
            "has a stack": false,
            "json": "not JSON",
            "length": 43,
            "names a script file": false
        },
        "e.toString()": {
            "has a stack": false,
            "json": "not JSON",
            "length": 43,
            "names a script file": false
        },
        "name": "TypeError"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "error.create": {
        "'' + e": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 658,
            "names a script file": true
        },
        "String(e)": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 658,
            "names a script file": true
        },
        "`${e}`": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 658,
            "names a script file": true
        },
        "e.toString()": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 658,
            "names a script file": true
        },
        "name": "SSV_PROBE"
    },
    "new Error": {
        "'' + e": {
            "has a stack": false,
            "json": "not JSON",
            "length": 8,
            "names a script file": false
        },
        "String(e)": {
            "has a stack": false,
            "json": "not JSON",
            "length": 8,
            "names a script file": false
        },
        "`${e}`": {
            "has a stack": false,
            "json": "not JSON",
            "length": 8,
            "names a script file": false
        },
        "e.toString()": {
            "has a stack": false,
            "json": "not JSON",
            "length": 8,
            "names a script file": false
        },
        "name": "Error"
    },
    "platform error from query.runSuiteQL": {
        "'' + e": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 1295,
            "names a script file": true
        },
        "String(e)": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 1295,
            "names a script file": true
        },
        "`${e}`": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 1295,
            "names a script file": true
        },
        "e.toString()": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 1295,
            "names a script file": true
        },
        "name": "INVALID_SEARCH_TYPE"
    },
    "platform error from search.create": {
        "'' + e": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 1353,
            "names a script file": true
        },
        "String(e)": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 1353,
            "names a script file": true
        },
        "`${e}`": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 1353,
            "names a script file": true
        },
        "e.toString()": {
            "has a stack": true,
            "json": [
                "cause",
                "id",
                "message",
                "name",
                "notifyOff",
                "stack",
                "type",
                "userFacing"
            ],
            "length": 1353,
            "names a script file": true
        },
        "name": "INVALID_RCRD_TYPE"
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

- **A NetSuite error** (thrown by `N/search` or `N/query`, or made with `error.create`): `String(e)`, `${e}`, `"" + e` and `e.toString()` all give the same JSON, with the keys `cause`, `id`, `message`, `name`, `notifyOff`, `stack`, `type` and `userFacing`. It has a stack and names script files. This is what [suitelet-write-error](suitelet-write-error.md) saw for `String(e)` in a Suitelet.
- **A plain JavaScript error** (`new Error`, a `TypeError` from the engine): the same four forms give the name and the message only.

The strings were measured inside the RESTlet, not read from a response. A RESTlet that returns such a string sends it, stack included, to the caller.

There is no `error-string-forms.expect.json`: the lengths depend on the paths and line numbers of the runner's own files, which change with the package.

## Decision

[`noStackInResponse`](../../rules/noStackInResponse.md) reports all four forms of a caught error, when a RESTlet entry point returns them and when they are written with `response.write` or `writeLine` (maintainer's decision, #305). Before, it reported three of them, not `e.toString()`, and only when written. The rule can't tell a NetSuite error from a plain one, so its message says the string may carry the stack, and advises `e.message`.
