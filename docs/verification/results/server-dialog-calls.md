# `N/ui/dialog` in a RESTlet shows nothing, does not throw and returns no Promise

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/server-dialog-calls.js](../../../verification/probes/server-dialog-calls.js)
- **Contradictions settled:** C-055 (the methods of `N/ui/dialog`)
- **Issue:** [#323](https://github.com/nemchik/biome-plugin-suitescript/issues/323), [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * What do `alert`, `confirm` and `create` of `N/ui/dialog` do when a server
 * script calls them (#323)? Oracle marks the module client-only and says that a
 * module in a script type that does not support it causes an execution error, and
 * `noWrongScriptTypeModules` reports it as an error. But the module loads in a
 * RESTlet (server-promise-members), and what its methods then do is untested.
 *
 * Each case reports whether the call threw or what it returned. A Promise is
 * never awaited, since one that never settles ends the whole request (package
 * guide, Troubleshooting): the probe listens to it, gives it 200 turns of the
 * microtask queue, and says whether it settled by then. There is no timer in a
 * server script to wait longer with, so "pending" means only that.
 *
 * Controls: a member the module does not have, to show what a missing function
 * does, and `create` with bad buttons, for which Oracle documents two errors, to
 * show whether the call reaches the real implementation.
 *
 * `method` picks the calls: `all`, or one method alone if a call spoils the
 * response. The module is loaded with `require` inside `run()`, never as a
 * `define` dependency, so a failed load cannot take the runner down. No
 * permission; it returns no account data.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @param method ^(all|alert|confirm|create)$
 * @rule noWrongScriptTypeModules
 */
define([], () => ({
    async run({ method }) {
        const TURNS = 200;
        const result = {};
        // Engine report: docs/verification/automation.md, "Engine report".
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

        const describeError = (e) =>
            `${e?.name}: ${String(e?.message ?? e).slice(0, 300)}`;
        let dialog;
        result.loaded = "neither callback ran before require returned";
        try {
            require(["N/ui/dialog"], (module) => {
                dialog = module;
                result.loaded = "success";
            }, (e) => {
                result.loaded = `error: ${describeError(e)}`;
            });
        } catch (e) {
            result.loaded = `THROWS: ${describeError(e)}`;
        }
        if (!dialog) return result;

        const text = { message: "probe", title: "probe" };
        const button = { label: "OK", value: 1 };
        const CASES = [
            ["alert", "alert, title and message", (d) => d.alert(text)],
            ["alert", "alert, no argument", (d) => d.alert()],
            ["confirm", "confirm, title and message", (d) => d.confirm(text)],
            ["confirm", "confirm, no argument", (d) => d.confirm()],
            [
                "create",
                "create, one button",
                (d) => d.create({ ...text, buttons: [button] }),
            ],
            ["create", "create, no buttons", (d) => d.create(text)],
            [
                "create",
                "create, buttons not an array (control)",
                (d) => d.create({ ...text, buttons: "OK" }),
            ],
            [
                "create",
                "create, a button without a value (control)",
                (d) => d.create({ ...text, buttons: [{ label: "OK" }] }),
            ],
        ];

        for (const name of ["alert", "confirm", "create"]) {
            result[`typeof ${name}`] = typeof dialog[name];
        }
        try {
            dialog.ssvNoSuchMethod(text);
            result["a method that does not exist (control)"] = "returned";
        } catch (e) {
            result["a method that does not exist (control)"] =
                `THROWS: ${describeError(e)}`;
        }

        const watched = [];
        for (const [of, name, call] of CASES) {
            if (method !== "all" && method !== of) continue;
            try {
                const value = call(dialog);
                if (typeof value?.then !== "function") {
                    result[name] =
                        `returned ${value === null ? "null" : typeof value}: ${String(value).slice(0, 80)}`;
                    continue;
                }
                result[name] =
                    `returned a Promise, pending after ${TURNS} turns`;
                watched.push(name);
                value.then(
                    (settled) => {
                        result[name] =
                            `returned a Promise that resolved: ${typeof settled}: ${String(settled).slice(0, 80)}`;
                    },
                    (e) => {
                        result[name] =
                            `returned a Promise that REJECTS: ${describeError(e)}`;
                    },
                );
            } catch (e) {
                result[name] = `THROWS: ${describeError(e)}`;
            }
        }
        // Gives settled Promises their callbacks, without waiting for the others.
        for (let turn = 0; watched.length > 0 && turn < TURNS; turn++) {
            await Promise.resolve();
        }
        // A copy, so a Promise that settles later cannot change the answer.
        return { ...result };
    },
}));
```

## Results

```json
{
    "a method that does not exist (control)": "THROWS: TypeError: dialog.ssvNoSuchMethod is not a function",
    "alert, no argument": "returned null: null",
    "alert, title and message": "returned null: null",
    "confirm, no argument": "returned boolean: true",
    "confirm, title and message": "returned boolean: true",
    "create, a button without a value (control)": "returned undefined: undefined",
    "create, buttons not an array (control)": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: null is expected as null. ",
    "create, no buttons": "returned boolean: true",
    "create, one button": "returned number: 1",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "loaded": "success",
    "typeof alert": "function",
    "typeof confirm": "function",
    "typeof create": "function"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 5000,
        "before": 5000
    }
}
```

## Explanation

On a server the three methods exist, but they are not the documented ones, which return a Promise:

| Call                                         | Returned                     |
| -------------------------------------------- | ---------------------------- |
| `alert`, with and without options            | `null`                       |
| `confirm`, with and without options          | `true`                       |
| `create` with one button of value 1          | `1`, that button's value     |
| `create` without buttons                     | `true`                       |
| `create` with a button that has no value     | `undefined`                  |
| `create` with `buttons` that is not an array | threw `WRONG_PARAMETER_TYPE` |

A method the module does not have threw a `TypeError`, so the results above come from real functions, and the refused `buttons` shows that `create` reads its options.

- **`confirm` answers `true` though nobody was asked.** Code that tests the result goes on as if the user had agreed.
- **None of the results has a `then`.** `dialog.confirm(...).then(...)`, the documented use, therefore throws a `TypeError` (it follows from the values returned; the probe did not chain a call).

Oracle's [module table](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html) says that a module in a script type that does not support it means "an execution error will occur". For these calls none did, except the one with bad `buttons`.

Tested in a RESTlet, with the module loaded by `require`. Not tested: `N/ui/dialog` as a `define` dependency, and the methods in other server script types.

There is no `server-dialog-calls.expect.json`.

## Decision

- C-055 now covers the methods of `N/ui/dialog`.
- [`noWrongScriptTypeModules`](../../rules/noWrongScriptTypeModules.md) keeps reporting the module in a server script as an `error`: the code silently does the wrong thing, which is what `error` means ([Severity and presets](../../rule-priority.md#severity-and-presets)). Its message, "N/ui/dialog is only supported in client scripts.", claims no error and stays. Its comment and page say what the methods do.
