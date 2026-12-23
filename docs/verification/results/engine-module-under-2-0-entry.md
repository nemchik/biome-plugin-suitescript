# Which engine runs a custom module loaded by a 2.0 entry script

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: two Suitelet script records (one tagged 2.0, one tagged 2.1) and four custom modules created with SuiteCloud `project:deploy` in a throwaway SDF project, each Suitelet opened with a same-origin `fetch` in the logged-in browser session; everything deleted afterwards
- **Script type:** Suitelet (entry), custom modules
- **Contradictions settled:** none
- **Issue:** [#232](https://github.com/nemchik/biome-plugin-suitescript/issues/232) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192))

[engine-untagged](engine-untagged.md) and [engine-tagged-2-0](engine-tagged-2-0.md) showed that under a **2.1** entry script an untagged module and a 2.0-tagged module both run on the 2.1 engine. This page tests the other direction: modules under a **2.0** entry script, including a 2.1-tagged module written with ES2015+ syntax.

## Test

The 2.0 Suitelet (the 2.1 one is the same file tagged `@NApiVersion 2.1`):

```js
/**
 * Check 1 (#232): which engine runs custom modules loaded by a 2.0 Suitelet.
 *
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define(["require", "./bps3_mod21", "./bps3_modnone", "./bps3_mod20"], function (
    req,
    mod21,
    modnone,
    mod20,
) {
    function engine() {
        return {
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
            intl: typeof Intl,
            graal: typeof Graal,
            java: typeof java,
        };
    }
    function onRequest(context) {
        var out = { entry: engine() };
        function mod(name, m) {
            try {
                out[name] = { atLoad: m.atLoad, atCall: m.atCall() };
            } catch (e) {
                out[name] = "THROWS: " + e.name + ": " + e.message;
            }
        }
        mod("mod21", mod21);
        mod("modnone", modnone);
        mod("mod20", mod20);
        try {
            req(
                ["./bps3_mod21es6"],
                function (m) {
                    mod("mod21es6", m);
                },
                function (err) {
                    out.mod21es6 =
                        "ERRBACK: " + (err && err.name + ": " + err.message);
                },
            );
            if (!out.mod21es6)
                out.mod21es6 = "callback not called synchronously";
        } catch (e) {
            out.mod21es6 = "THROWS: " + e.name + ": " + e.message;
        }
        context.response.write(JSON.stringify(out));
    }
    return { onRequest: onRequest };
});
```

`bps3_mod21.js`, `bps3_modnone.js` and `bps3_mod20.js` are the same ES5 module, tagged `@NApiVersion 2.1`, untagged, and tagged `@NApiVersion 2.0`:

```js
/**
 * Check 1 (#232): engine report from a custom module (tag: 21).
 * @NApiVersion 2.1
 */
define([], function () {
    function engine() {
        return {
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
            intl: typeof Intl,
            graal: typeof Graal,
            java: typeof java,
        };
    }
    var atLoad = engine();
    return { atLoad: atLoad, atCall: engine };
});
```

`bps3_mod21es6.js`, tagged 2.1 and written with ES2015+ syntax (arrow functions, `const`, a class, spread, a template literal):

```js
/**
 * Check 1 (#232): a 2.1-tagged module written with ES2015+ syntax.
 * @NApiVersion 2.1
 */
define([], () => {
    const engine = () => ({
        promise: typeof Promise,
        toSource: typeof Object.prototype.toSource,
        intl: typeof Intl,
    });
    class Probe {
        static report() {
            return { ...engine(), template: `ok` };
        }
    }
    return { atLoad: engine(), atCall: () => Probe.report() };
});
```

## Results

2.0 Suitelet (HTTP 200; `atLoad` and `atCall` of each ES5 module were identical to `entry`):

```json
{
    "entry": {
        "promise": "undefined",
        "toSource": "function",
        "intl": "undefined",
        "graal": "undefined",
        "java": "object"
    },
    "mod21": { "atLoad": "<same as entry>", "atCall": "<same as entry>" },
    "modnone": { "atLoad": "<same as entry>", "atCall": "<same as entry>" },
    "mod20": { "atLoad": "<same as entry>", "atCall": "<same as entry>" },
    "mod21es6": "THROWS: UNEXPECTED_ERROR: syntax error (/SuiteScripts/probe192c/bps3_mod21es6.js#5)"
}
```

2.1 Suitelet (HTTP 200; `atLoad` and `atCall` of each ES5 module were identical to `entry`):

```json
{
    "entry": {
        "promise": "function",
        "toSource": "undefined",
        "intl": "object",
        "graal": "undefined",
        "java": "undefined"
    },
    "mod21": { "atLoad": "<same as entry>", "atCall": "<same as entry>" },
    "modnone": { "atLoad": "<same as entry>", "atCall": "<same as entry>" },
    "mod20": { "atLoad": "<same as entry>", "atCall": "<same as entry>" },
    "mod21es6": {
        "atLoad": {
            "promise": "function",
            "toSource": "undefined",
            "intl": "object"
        },
        "atCall": {
            "promise": "function",
            "toSource": "undefined",
            "intl": "object",
            "template": "ok"
        }
    }
}
```

The dynamic `require` callback ran synchronously in both.

## Explanation

**The entry script's version picks the engine for every module it loads; a module's own `@NApiVersion` is ignored.** Under the 2.0 Suitelet, the 2.1-tagged, untagged and 2.0-tagged modules all ran on Rhino (`toSource` a function, no `Promise`, no `Intl`, Rhino's `java` global), both while the module loaded and when it was called. Under the 2.1 Suitelet all three ran on the 2.1 engine, the 2.0-tagged one included, as [engine-tagged-2-0](engine-tagged-2-0.md) found under the runner.

So a 2.1 tag does not protect a module from a 2.0 caller: the 2.1-tagged module written with ES2015+ syntax could not even be loaded by the 2.0 Suitelet (`UNEXPECTED_ERROR: syntax error` at line 5, its first arrow function), while the same file loaded and ran under the 2.1 Suitelet.

Oracle's "SuiteScript 2.1 JSDoc Tags" page says the tag on a custom module "can be used to prevent compatibility issues if a script that references your custom module uses another SuiteScript version". At run time it does not: it changes neither the engine nor whether a 2.0 caller can load the file. It may still matter for upload validation of the module file itself (not tested here). This is not recorded as a contradiction: the page states a purpose, not a behavior.

With "Execute SuiteScript 2.0 Server Scripts as 2.1" checked, the 2.0 Suitelet behaves like the 2.1 one, including loading the ES2015+ module: see [engine-20-to-21-switch](engine-20-to-21-switch.md).

## Decision

`requireApiVersion21`'s source comment cites this page: a module's tag never picks the engine, so tagging every module 2.1 is about uploads and the 2028.2 removal, not about how the module runs. The rule does not change (opt-in, no preset; the 1.0 review later made it `warn`, ADR 0013). Later (2.0, #315): the rule, now `preferLibraryApiVersion`, moves to `strict` (the preset called `all` until 2.0). [The 2.0 vs 2.1 research page](../../research/suitescript-2-0-vs-2-1.md) now says the module rule holds for both entry versions.
