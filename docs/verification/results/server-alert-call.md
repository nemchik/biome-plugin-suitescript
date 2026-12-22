# What `alert`, `confirm`, `prompt` and `print` do in a server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-22
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet, `@NApiVersion 2.1` (the engine check reports 2.1)
- **Probe:** [verification/probes/server-alert-call.js](../../../verification/probes/server-alert-call.js)
- **Contradictions settled:** none
- **Issue:** [#310](https://github.com/nemchik/biome-plugin-suitescript/issues/310) (spec [#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305), for [#311](https://github.com/nemchik/biome-plugin-suitescript/issues/311))

## Test

```js
/**
 * What do `alert`, `confirm`, `prompt` and `print` do when a server script
 * calls them? server-globals-browser-node found these four defined in a RESTlet
 * and a Suitelet, while `noBrowserGlobals` reports `alert` as missing. #311
 * needs to know whether a call works, does nothing or throws. They are called
 * in a probe of their own, so a call that spoils the response cannot take the
 * other probe's results with it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noBrowserGlobals
 */
define([], () => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                const value = fn();
                result[key] =
                    `returned ${value === null ? "null" : typeof value}: ${String(value).slice(0, 80)}`;
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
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
        // A name that is not defined, to show what a missing global does.
        t("fetch (control, missing)", () => fetch("probe"));
        t("alert", () => alert("probe"));
        t("confirm", () => confirm("probe"));
        t("prompt", () => prompt("probe", "default"));
        t("print", () => print("probe"));
        return result;
    },
}));
```

## Results

```json
{
    "alert": "returned undefined: undefined",
    "confirm": "returned boolean: true",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "fetch (control, missing)": "THROWS: ReferenceError: fetch is not defined",
    "print": "returned undefined: undefined",
    "prompt": "returned string: "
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

None of the four throws in a 2.1 RESTlet, and the script carries on after each. The control, `fetch`, which is missing, throws a `ReferenceError`.

- `alert("probe")` returns `undefined`.
- `confirm("probe")` returns `true`, with nobody asked.
- `prompt("probe", "default")` returns an empty string, not the default passed.
- `print("probe")` returns `undefined`.

A second run gave the same result. The probe did not look for the text anywhere, such as the execution log, so it does not show whether any of it is recorded.

[server-globals-browser-node](server-globals-browser-node.md) and [its Suitelet half](server-globals-browser-node-suitelet.md) found the four defined in both script types. The calls were tested in a RESTlet only.

## Decision

Evidence for #311. `alert` exists and does not throw, so `noBrowserGlobals`' message, "does not exist in server scripts", is wrong for it, and #311's criterion that no name the probe found is reported takes it off the list. No rule changed here.
