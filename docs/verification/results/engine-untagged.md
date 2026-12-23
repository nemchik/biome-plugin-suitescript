# Which engine runs an untagged custom module loaded by a 2.1 script

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/engine-untagged.js](../../../verification/probes/engine-untagged.js)
- **Contradictions settled:** none
- **Issue:** #232 (spec #192, user story 18)

## Test

```js
/**
 * Which engine runs a module with no API version tag when a 2.1 script
 * (the runner) loads it? Oracle's JSDoc tags page says the tag is optional on
 * a custom module but can prevent compatibility issues. This file is written
 * in ECMAScript 5 on purpose: no arrow functions, `const`, `let`, template
 * literals or trailing commas in calls, so it uploads whichever version its
 * missing tag is validated as. Keep every call on one line: the formatter
 * adds a trailing comma to a call it wraps.
 *
 * The engine is told apart by Rhino-only and GraalJS-only features, not by a
 * documented API: `Object.prototype.toSource` exists in Rhino (2.0) and not
 * in 2.1 (Oracle's differences page, D-08 in
 * docs/research/suitescript-2-0-vs-2-1.md), `Promise` does not exist in 2.0,
 * and `Graal` is GraalJS's own global. `runtime.getCurrentScript().apiVersion`
 * names the entry script's version (the runner's), not this module's.
 * #232 records it for `requireApiVersion21`'s docs.
 *
 * @scriptType Restlet
 * @rule requireApiVersion21
 */
// biome-ignore-all lint/complexity/useArrowFunction: ECMAScript 5 on purpose (see above).
// biome-ignore-all lint/style/useTemplate: ECMAScript 5 on purpose (see above).
define(["N/runtime"], function (runtime) {
    function describe(read) {
        try {
            return read();
        } catch (e) {
            return "THROWS: " + e.name + ": " + e.message;
        }
    }
    function apiVersion() {
        return String(runtime.getCurrentScript().apiVersion);
    }
    function stackType() {
        return typeof new Error("x").stack;
    }
    return {
        run: function () {
            var toSource = typeof Object.prototype.toSource;
            var promise = typeof Promise;
            var guess = "unknown";
            if (toSource === "function") guess = "2.0";
            else if (promise === "function") guess = "2.1";
            return {
                engine: {
                    graal: typeof Graal,
                    guess: guess,
                    promise: promise,
                    toSource: toSource,
                },
                entryScriptApiVersion: describe(apiVersion),
                java: typeof Java,
                packages: typeof Packages,
                stackType: describe(stackType),
            };
        },
    };
});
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
    "entryScriptApiVersion": "2.1",
    "java": "undefined",
    "packages": "undefined",
    "stackType": "string"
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

The probe has no `@NApiVersion` tag and is loaded with `define()` by the runner, a 2.1 RESTlet. It ran on the 2.1 engine: `Promise` exists, `Object.prototype.toSource` (Rhino only, D-08 in [the 2.0 vs 2.1 research page](../../research/suitescript-2-0-vs-2-1.md)) does not, and neither do Rhino's `java` and `Packages` globals. `entryScriptApiVersion` is the entry script's version (the runner's 2.1), not the module's. So **an untagged custom module runs as the 2.1 script that loads it**. [engine-tagged-2-0](engine-tagged-2-0.md) shows the same for a module tagged `@NApiVersion 2.0`: under a 2.1 entry script the module's own tag does not pick the engine.

Oracle's "SuiteScript 2.1 JSDoc Tags" page makes the tag optional on a custom module and says it "can be used to prevent compatibility issues if a script that references your custom module uses another SuiteScript version". It does not say which engine runs an untagged module; this result answers that for a 2.1 caller.

**The entry script's own tag does pick the engine.** A hand check recorded on [engine-tagged-2-0](engine-tagged-2-0.md) (not a runner probe) ran a RESTlet script record tagged `@NApiVersion 2.0` on Rhino with this account's preferences. Only a module's tag is overridden by the entry script that loads it.

Not verified:

- Which engine runs an untagged module loaded by a **2.0** entry script. The runner is 2.1, so it cannot load the module from a 2.0 entry; a hand-deployed 2.0 script record that loads it would settle it. The probable answer, Rhino, is unverified. Later: [engine-module-under-2-0-entry](engine-module-under-2-0-entry.md) settled it: Rhino.
- The other account preference settings. With "Execute SuiteScript 2.0 Server Scripts as 2.1" checked, Oracle says a 2.0 server script runs as 2.1; not tested here.

## Decision

`requireApiVersion21`'s docs state the result: an untagged custom module runs as the 2.1 script that loads it, so the rule's value is not the engine under a 2.1 caller but a module that also loads under a 2.0 script, a stated version, and the 2028.2 removal of 2.0/2.x. The rule stays opt-in in no preset (spec #192, user story 19; the 1.0 review later made it `warn`, ADR 0013): what it reports does not change. Later (2.0, #315): the rule, now `preferLibraryApiVersion`, moves to `strict` (the preset called `all` until 2.0). Its source comment cites this page and [engine-tagged-2-0](engine-tagged-2-0.md) in place of "unverified", and the README and rule page list both as verifications. The probe's `result` is its expected output (`engine-untagged.expect.json`).
