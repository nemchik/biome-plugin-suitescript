# `toSource()` in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the verification runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/to-source.js](../../../verification/probes/to-source.js)
- **Contradictions settled:** none
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

```js
/**
 * Does `toSource()` exist in a 2.1 server script? Oracle's 2.0/2.1 differences
 * page says it throws in 2.1 ("not a valid function"; D-08 in
 * docs/research/suitescript-2-0-vs-2-1.md).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noToSource
 */
define([], () => ({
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
        t(
            "typeof Object.prototype.toSource",
            () => typeof Object.prototype.toSource,
        );
        t(
            "typeof Function.prototype.toSource",
            () => typeof Function.prototype.toSource,
        );
        t(
            "typeof Array.prototype.toSource",
            () => typeof Array.prototype.toSource,
        );
        t("({ a: 1 }).toSource()", () => ({ a: 1 }).toSource());
        t("[1, 2].toSource()", () => [1, 2].toSource());
        return result;
    },
}));
```

## Results

```json
{
    "({ a: 1 }).toSource()": "THROWS: TypeError: (intermediate value).toSource is not a function",
    "[1, 2].toSource()": "THROWS: TypeError: (intermediate value).toSource is not a function",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "typeof Array.prototype.toSource": "undefined",
    "typeof Function.prototype.toSource": "undefined",
    "typeof Object.prototype.toSource": "undefined"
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

`Object.prototype.toSource`, `Array.prototype.toSource` and `Function.prototype.toSource` do not exist in 2.1, and calling `toSource()` throws `TypeError: ... is not a function`. This matches Oracle's [The toSource Method](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526567170.html) page (D-08 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)). The 2.0 side was not run by the probe (the runner is 2.1), but the hand-deployed 2.0 RESTlet of the D-11 check ([restlet-string-return](restlet-string-return.md)) reported `typeof Object.prototype.toSource` as `function`, so the method exists in 2.0 and is gone in 2.1.

## Decision

`noToSource` stays `error` in `recommended`; its comment now cites this page instead of "unverified".
