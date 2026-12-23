# Which engine runs a module tagged `@NApiVersion 2.0` loaded by a 2.1 script

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner); hand check: deployed RESTlet script records (2.0 and 2.1, created with SDF `project:deploy`), called from the browser console with a same-origin `fetch` in the logged-in session
- **Script type:** RESTlet
- **Probe:** [verification/probes/engine-tagged-2-0.js](../../../verification/probes/engine-tagged-2-0.js)
- **Contradictions settled:** none
- **Issue:** #232 (spec #192, user stories 18 and 41)

## Test

```js
/**
 * Which engine runs a module whose API version tag says 2.0 when a 2.1 script (the
 * runner) loads it? If the tag took effect it runs in Rhino; if the 2.1
 * loader wins, every "2.0 side" this batch might read from a 2.0-tagged
 * module is really the 2.1 side (spec #192, user story 41). Written in
 * ECMAScript 5 on purpose: upload validates a 2.0-tagged file with 2.0
 * syntax rules, so ES2015 syntax here (arrow functions, `const`, template
 * literals, a trailing comma in a call) would fail the whole deploy (D-15).
 * Keep every call on one line: the formatter adds a trailing comma to a call
 * it wraps.
 *
 * The engine is told apart as in engine-untagged: `Object.prototype.toSource`
 * (Rhino only, D-08), `Promise` (2.1 only) and `Graal` (GraalJS's global).
 * No rule or contradiction yet: #232 records it.
 *
 * @NApiVersion 2.0
 * @scriptType Restlet
 * @tooling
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

### Hand check: 2.0 and 2.1 RESTlet script records

Not a runner probe. Two RESTlet script records were created with SDF `project:deploy` and called with `GET ?kind=engine` from the browser console. The 2.0 one is ECMAScript 5 (D-15); the 2.1 one returns the same keys from arrow functions. The 2.0 file, verbatim (its other kinds serve a RESTlet return-type check that belongs to another ticket):

```js
/**
 * D-11 and C-029 (#223): does a 2.0 RESTlet wrap its return value in
 * JSON.stringify (so a returned JSON string arrives double-encoded)? The 2.0
 * half; bps_probe_rl21.js is the same in 2.1. The `kind` (a GET parameter, or
 * the POST body: {"kind": ...} as JSON or the bare word as text/plain) picks
 * the return value. ECMAScript 5 on purpose (D-15).
 *
 * @NApiVersion 2.0
 * @NScriptType Restlet
 */
define([], function () {
    function engine() {
        var toSource = typeof Object.prototype.toSource;
        var promise = typeof Promise;
        var guess = "unknown";
        if (toSource === "function") guess = "2.0";
        else if (promise === "function") guess = "2.1";
        return {
            graal: typeof Graal,
            guess: guess,
            promise: promise,
            toSource: toSource,
        };
    }
    function answer(kind) {
        if (kind === "json") return JSON.stringify({ name: "jane" });
        if (kind === "plain") return "flower";
        if (kind === "object") return { name: "jane" };
        if (kind === "engine") return engine();
        return "unknown kind";
    }
    function kindOf(body) {
        if (body && typeof body === "object") return body.kind;
        return String(body);
    }
    return {
        get: function (params) {
            return answer(params.kind);
        },
        post: function (body) {
            return answer(kindOf(body));
        },
    };
});
```

## Results

The probe, loaded by the runner:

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

Hand check, 2.0 RESTlet script record: `{"graal": "undefined", "guess": "2.0", "promise": "undefined", "toSource": "function"}`. 2.1 RESTlet script record: `guess` `2.1`, `Promise` a function, no `toSource`.

## Explanation

**A module's tag does not pick the engine; the entry script's does.** The probe is tagged `@NApiVersion 2.0` and loaded with `define()` by the runner, a 2.1 RESTlet. It ran on the 2.1 engine: `Promise` exists, `Object.prototype.toSource` (Rhino only, D-08 in [the 2.0 vs 2.1 research page](../../research/suitescript-2-0-vs-2-1.md)) does not, and neither do Rhino's `java` and `Packages` globals; `entryScriptApiVersion` is the runner's 2.1. An untagged module behaves the same ([engine-untagged](engine-untagged.md)).

The hand check shows the other side: a RESTlet **script record** whose file is tagged `@NApiVersion 2.0` ran on Rhino (`toSource` a function, no `Promise`) with this account's preferences, and the 2.1 one on the 2.1 engine. Two more hand checks in the same sandbox agree that a 2.0 script record is evaluated on Rhino: SDF creation of a 2.0 Suitelet record that loads `N/pgp` or `N/crypto/random` (2.1-only, D-14) failed with a loader error from `org.mozilla.javascript`, and a 2.0 Suitelet record with an arrow function failed at creation with "SuiteScript 2.0 entry point scripts must implement one script type function", while one with `const` was created (D-15, C-026).

So for spec #192's probe batch (user story 41): a probe tagged 2.0 reports the **2.1** side, because the runner loads it. A 2.0 behaviour can only be read from a 2.0 script record, as the hand checks did.

Oracle's "SuiteScript 2.1 JSDoc Tags" page says the tag on a custom module "can be used to prevent compatibility issues if a script that references your custom module uses another SuiteScript version". Under a 2.1 caller the tag did not change the engine here; it may still matter for upload validation of the file and for a 2.0 caller, neither tested here.

Settled later (2026-12-16, batch 3 hand checks):

- A module loaded by a 2.0 entry script runs on Rhino whatever its tag, and a 2.1-tagged module written with ES2015+ syntax fails to load there: [engine-module-under-2-0-entry](engine-module-under-2-0-entry.md).
- With the account preference "Execute SuiteScript 2.0 Server Scripts as 2.1" checked, a 2.0 server script runs exactly like 2.1, as Oracle says: [engine-20-to-21-switch](engine-20-to-21-switch.md).

## Decision

`requireApiVersion21`'s docs state the result together with [engine-untagged](engine-untagged.md): under a 2.1 entry script, a module runs as 2.1 whatever its own tag says; a 2.0 script record runs on Rhino with these preferences. The rule's behaviour does not change (opt-in, no preset; the 1.0 review later made it `warn`, ADR 0013). Later (2.0, #315): the rule, now `preferLibraryApiVersion`, moves to `strict` (the preset called `all` until 2.0). Probes that need the 2.0 side cannot get it from the runner: they need a hand-deployed 2.0 script record. The probe's `result` is its expected output (`engine-tagged-2-0.expect.json`).
