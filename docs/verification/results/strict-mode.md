# Strict mode without `'use strict'` in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the verification runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/strict-mode.js](../../../verification/probes/strict-mode.js)
- **Contradictions settled:** C-030
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

```js
/**
 * Is a 2.1 server script strict without `'use strict'`? Oracle's strict-mode
 * page says an undeclared assignment throws a ReferenceError in 2.1, but its
 * only sample uses the directive (C-030; D-04 in
 * docs/research/suitescript-2-0-vs-2-1.md). Each case is compiled with
 * `new Function`, so the directive is the only difference between a pair,
 * and run once from the probe's own module code for comparison. Names are
 * prefixed `ssvStrict` so a sloppy-mode assignment leaks nothing that matters;
 * each is deleted afterwards. The runs with and without the directive assign
 * different names, so the first cannot hide the second's ReferenceError.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-030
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
        const cases = {
            "arguments.callee": "return typeof arguments.callee",
            "this in a plain call":
                "return (function () { return this === undefined ? 'undefined' : typeof this })()",
            // Each run gets its own global name: a sloppy run's leaked global would
            // make the strict run's assignment succeed (#228).
            "undeclared assignment": (global) =>
                `${global} = 1; return 'assigned'`,
        };
        for (const name of Object.keys(cases)) {
            const body = (global) =>
                typeof cases[name] === "function"
                    ? cases[name](global)
                    : cases[name];
            t(`${name}, no directive`, () =>
                new Function(body("ssvStrictSloppy"))(),
            );
            t(`${name}, 'use strict'`, () =>
                new Function(`'use strict'; ${body("ssvStrictStrict")}`)(),
            );
        }
        // The probe's own module code, with no directive in this file.
        t("this in a plain call, this file", () =>
            (function () {
                return this === undefined ? "undefined" : typeof this;
            })(),
        );
        t("undeclared assignment, this file", () => {
            ssvStrictFile = 1;
            return "assigned";
        });
        t("cleanup", () => {
            const global = Function("return this")() || {};
            delete global.ssvStrictSloppy;
            delete global.ssvStrictStrict;
            delete global.ssvStrictFile;
            return "done";
        });
        return result;
    },
}));
```

## Results

```json
{
    "arguments.callee, 'use strict'": "THROWS: TypeError: 'caller', 'callee', and 'arguments' properties may not be accessed on strict mode functions or the arguments objects for calls to them",
    "arguments.callee, no directive": "function",
    "cleanup": "done",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "this in a plain call, 'use strict'": "undefined",
    "this in a plain call, no directive": "object",
    "this in a plain call, this file": "object",
    "undeclared assignment, 'use strict'": "THROWS: ReferenceError: ssvStrictStrict is not defined",
    "undeclared assignment, no directive": "assigned",
    "undeclared assignment, this file": "assigned"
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

Without a directive, 2.1 code is sloppy: in the probe's own file and in a `new Function` body, `this` in a plain call is an object, an assignment to an undeclared name creates a global, and `arguments.callee` is a function. With `'use strict'` the same code is strict: `this` is `undefined`, the undeclared assignment throws `ReferenceError`, and `arguments.callee` throws `TypeError`. Each run assigns its own global name, so the sloppy run cannot hide the strict run's error (the first run's single name did; this page is from the rerun after that fix).

Oracle's [Strict Mode](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526433919.html) page says an undeclared assignment throws in 2.1 and that 2.0 ignores `'use strict'`; its only sample uses the directive. The result: 2.1 is strict only with the directive (C-030). So D-04 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md) breaks a 2.0 file that has `'use strict'` and assigns an undeclared name, not every 2.0 file.

## Decision

Biome's native `noUndeclaredVariables` is turned on in `recommended` and `all` as `error` (#239). A read of an undeclared name throws `ReferenceError` in any mode, and an undeclared assignment throws under `'use strict'` (which 2.0 ignored) and otherwise silently creates a global.

Legacy false-positive check, 2026-12-16, Biome 2.6.11 with only `noUndeclaredVariables` on and the presets' globals (`define`, `require`, `log`, `util`):

- 62 public SuiteScript files (the samples in Oracle's SuiteCloud SDK repository, the type definitions repository and this plugin's example repository): 2 diagnostics, both `nlapi*` calls in the example repository's deliberate SuiteScript 1.0 file. They are true positives (`nlapi*` does not exist in 2.x), which `noSuiteScript1Api` also reports.
- The legacy codebase dry run (#237): no diagnostics.

Browser globals (`window`, `document`) are known to Biome and not reported. A client script that relies on a page global NetSuite does not document, such as `jQuery`, is reported; none of the files checked did. C-030 is verified.

Correction (2026-12-21, 1.1.0 release gate, #292): the legacy codebase dry run linted that project's compiled output, not its sources, which [ADR 0017](../../adr/0017-lint-script-sources-never-build-output.md) now rules out. On a scratch copy of its sources (290 files: 242 `.js`, 48 `.ts`) with their file-level suppressions removed, on Biome 2.6.11 with the plugin at 8f144a5 and the same globals, `noUndeclaredVariables` reports 109 diagnostics in 17 files:

- 59 are SuiteScript 1.0 API names (`nlapi*`, `nlobj*`) or NetSuite page globals. So, unlike the files checked above, that project does use page globals NetSuite does not document; a client script that relies on one can declare it in `javascript.globals`.
- 50 are real undeclared names in 2.x and 2.1 code: assignments with no declaration, which create a global, and reads of names never defined on that path. They were classified by name, not each traced.

Why the dry run found none is inferred, not proven: most of the compiled files, and all 17 source files above, carry a file-level `// biome-ignore-all lint` line added when the project was onboarded, which suppresses every lint rule in them; the output was not linted again to confirm it. The rule stays on; this corrects the evidence only.
