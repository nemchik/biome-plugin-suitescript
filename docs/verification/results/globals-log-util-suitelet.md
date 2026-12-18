# `log` and `util` are globals in a Suitelet too

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner)
- **Probe:** [verification/probes/globals-log-util-suitelet.js](../../../verification/probes/globals-log-util-suitelet.js)
- **Script type:** Suitelet
- **Contradictions settled:** C-001 (Suitelet)
- **Issue:** [#68](https://github.com/nemchik/biome-plugin-suitescript/issues/68)

## Test

```js
/**
 * The Suitelet half of #68: are `log` and `util` globals in a Suitelet, and
 * are they the same objects as the `N/log` and `N/util` modules? The RESTlet
 * half is globals-log-util. The learning skill says N/log is "not globally
 * available"; the upgrade skill and Oracle's `util Object` page say it is
 * loaded by default.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @contradiction C-001
 * @rule noGlobalShadowing
 */
define(["N/log", "N/util"], (logModule, utilModule) => ({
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
        t("typeof log (global)", () => typeof log);
        t("typeof util (global)", () => typeof util);
        t("log.debug works as a global", () => {
            log.debug("probe", "global log works in a Suitelet");
            return "ok";
        });
        t("N/log module is the global log", () => logModule === log);
        t("N/util module is the global util", () => utilModule === util);
        t("util.isArray works as a global", () => util.isArray([]));
        return result;
    },
}));
```

## Results

```json
{
    "N/log module is the global log": true,
    "N/util module is the global util": true,
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "log.debug works as a global": "ok",
    "typeof log (global)": "object",
    "typeof util (global)": "object",
    "util.isArray works as a global": true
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

In a Suitelet, as in a RESTlet ([globals-log-util](globals-log-util.md)), `log` and `util` exist as globals, `log.debug` and `util.isArray` work through them, and they are the same objects the `N/log` and `N/util` modules return. The learning skill's claim that `N/log` is "not globally available" is false for Suitelets too; Oracle's documentation and the upgrade skill are right. The probe ran on the 2.1 engine (the engine report). Map/Reduce, Scheduled, User Event and client scripts are still not tested: they wait on suitescript-verify support for those script types.

## Decision

[ADR 0006](../../adr/0006-suitescript-globals-have-two-opposite-loading-styles.md) already follows the documentation, and this confirms it for Suitelets. C-001 now cites this page for Suitelets; the other script types stay unchecked. No rule changes.
