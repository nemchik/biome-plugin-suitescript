# Rebinding `log` or `util` in a Suitelet hides the global and breaks nothing

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner)
- **Probe:** [verification/probes/globals-shadowing-suitelet.js](../../../verification/probes/globals-shadowing-suitelet.js)
- **Script type:** Suitelet
- **Contradictions settled:** C-001 (Suitelet)
- **Issue:** [#68](https://github.com/nemchik/biome-plugin-suitescript/issues/68)

## Test

```js
/**
 * The Suitelet half of #68's shadowing check: what happens in a Suitelet when
 * a module parameter reuses the name of the other global (`N/log` bound to
 * `util`, `N/util` bound to `log`)? The RESTlet half is globals-shadowing. The
 * upgrade skill says renaming `log` or `util` "can break logging or utility
 * calls".
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @contradiction C-001
 * @rule noGlobalShadowing
 */
define(["N/log", "N/util"], (util, log) => ({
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
        t("util (bound to N/log): typeof debug", () => typeof util.debug);
        t("util (bound to N/log): typeof isArray", () => typeof util.isArray);
        t("log (bound to N/util): typeof isArray", () => typeof log.isArray);
        t("log (bound to N/util): typeof debug", () => typeof log.debug);
        t("log.isArray([]) on the shadowing binding", () => log.isArray([]));
        t("util.debug call on the shadowing binding", () => {
            util.debug("probe", "N/log bound to util in a Suitelet");
            return "ok";
        });
        return result;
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
    "log (bound to N/util): typeof debug": "undefined",
    "log (bound to N/util): typeof isArray": "function",
    "log.isArray([]) on the shadowing binding": true,
    "util (bound to N/log): typeof debug": "function",
    "util (bound to N/log): typeof isArray": "undefined",
    "util.debug call on the shadowing binding": "ok"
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
        "after": 1000,
        "before": 1000
    }
}
```

## Explanation

In a Suitelet, a `define` parameter named `util` bound to `N/log` has `debug` and no `isArray`, and one named `log` bound to `N/util` has `isArray` and no `debug`. The local binding hides the global in its scope, and calls through it work: nothing fails when the script loads or runs. This matches the RESTlet result ([globals-shadowing](globals-shadowing.md)). The upgrade skill's warning that renaming `log` or `util` "can break logging or utility calls" holds only in the sense that the global is no longer reachable under that name in the scope; no call fails.

## Decision

`noGlobalShadowing` stays `warn`: its message names the hazard (the binding hides the global) and claims no failure. Its source comment and the README now cite this page beside the RESTlet one. No other rule changes.
