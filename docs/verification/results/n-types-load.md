# `N/types` at run time

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/n-types-load.js](../../../verification/probes/n-types-load.js)
- **Contradictions settled:** none
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * Does `N/types` load at run time? It exists only in the type definitions (no
 * Oracle module page; #110's audit), and upstream #474 shows Babel 8 keeping
 * a type-only import as a `define` dependency, which is said to fail in
 * NetSuite. `noInvalidModules` reports a runtime load of `N/types` (spec
 * #192, user story 76).
 *
 * The load is a `require` call inside `run()`, never a `define` dependency: a
 * dependency that fails to load would stop the whole host from loading. The
 * server `require` is expected to call back before it returns, so the probe
 * reports whether the success or error callback ran, or neither, rather than
 * wait on a Promise that might never settle. A control loads `N/runtime` the
 * same way.
 *
 * A writing probe only because the package does not know `N/types` and counts an
 * unknown module as writing (package guide, Modules); it writes nothing.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noInvalidModules
 */
define([], () => ({
    run() {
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
        result.typeofRequire = typeof require;
        const outcome = () => ({ called: "neither, before require returned" });
        const loaded = (state) => (module) => {
            state.called = "success";
            state.typeof = typeof module;
            state.keys =
                module && typeof module === "object"
                    ? Object.keys(module).length
                    : 0;
        };
        const failed = (state) => (e) => {
            state.called = "error";
            state.error = `${e?.name}: ${e?.message}`;
        };

        const control = outcome();
        try {
            require(["N/runtime"], loaded(control), failed(control));
        } catch (e) {
            control.called = `THROWS: ${e.name}: ${e.message}`;
        }
        result["require(['N/runtime']) control"] = control;

        const types = outcome();
        try {
            require(["N/types"], loaded(types), failed(types));
        } catch (e) {
            types.called = `THROWS: ${e.name}: ${e.message}`;
        }
        result["require(['N/types'])"] = types;

        try {
            const sync = require("N/types");
            result["require('N/types')"] = `returned ${typeof sync}`;
        } catch (e) {
            result["require('N/types')"] = `THROWS: ${e.name}: ${e.message}`;
        }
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
    "require('N/types')": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/types.js",
    "require(['N/runtime']) control": {
        "called": "success",
        "keys": 17,
        "typeof": "object"
    },
    "require(['N/types'])": {
        "called": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/types.js"
    },
    "typeofRequire": "function"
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
        "after": 4960,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

`N/types` does not exist on the server. Both `require('N/types')` and `require(['N/types'], ...)` throw `MODULE_DOES_NOT_EXIST: Module does not exist: N/types.js`, while the `N/runtime` control loads the same way (an object with 17 keys). So a script that loads `N/types` at run time, as a `define` dependency or a plain import compiled to one (upstream issue 474 of the type definitions repository), fails to load.

## Decision

`noInvalidModules` keeps reporting a runtime load of `N/types` as `error`. Its source comment now cites this page instead of marking the failure unverified.
