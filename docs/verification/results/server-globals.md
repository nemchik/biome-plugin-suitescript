# Browser and Node globals that do not exist in a server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet, `@NApiVersion 2.1` (the engine check reports 2.1)
- **Probe:** [verification/probes/server-globals.js](../../../verification/probes/server-globals.js)
- **Contradictions settled:** none
- **Issue:** [#229](https://github.com/nemchik/biome-plugin-suitescript/issues/229) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192), user story 35; [#52](https://github.com/nemchik/biome-plugin-suitescript/issues/52) to [#55](https://github.com/nemchik/biome-plugin-suitescript/issues/55))

## Test

```js
/**
 * Which browser and Node globals exist in a server script? `noBrowserGlobals`
 * adds each of `btoa`, `atob`, `Buffer`, `TextEncoder`, `DOMParser`,
 * `XMLSerializer`, `setTimeout` and `setInterval` that this shows missing
 * (spec #192, user story 35, #52 to #55). For each it reports `typeof` and,
 * when it is a function, whether a minimal call works. The package guide
 * already recorded the timer functions as undefined in a RESTlet at 2026.2;
 * this probe records them with the engine for the results page.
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
        // typeof never throws on an undeclared name, so each read is safe.
        t("typeof", () => ({
            atob: typeof atob,
            Buffer: typeof Buffer,
            btoa: typeof btoa,
            clearInterval: typeof clearInterval,
            clearTimeout: typeof clearTimeout,
            DOMParser: typeof DOMParser,
            fetch: typeof fetch,
            globalThis: typeof globalThis,
            queueMicrotask: typeof queueMicrotask,
            setInterval: typeof setInterval,
            setTimeout: typeof setTimeout,
            structuredClone: typeof structuredClone,
            TextDecoder: typeof TextDecoder,
            TextEncoder: typeof TextEncoder,
            URL: typeof URL,
            URLSearchParams: typeof URLSearchParams,
            XMLSerializer: typeof XMLSerializer,
        }));
        if (typeof btoa === "function") t("btoa('ab')", () => btoa("ab"));
        if (typeof atob === "function") t("atob('YWI=')", () => atob("YWI="));
        if (typeof Buffer === "function") {
            t("Buffer.from('ab').toString('base64')", () =>
                Buffer.from("ab").toString("base64"),
            );
        }
        if (typeof TextEncoder === "function") {
            t(
                "new TextEncoder().encode('ab').length",
                () => new TextEncoder().encode("ab").length,
            );
        }
        if (typeof DOMParser === "function") {
            t("DOMParser parses XML", () => {
                const doc = new DOMParser().parseFromString("<a/>", "text/xml");
                return doc.documentElement.nodeName;
            });
        }
        if (typeof XMLSerializer === "function") {
            t("new XMLSerializer() type", () => typeof new XMLSerializer());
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
    "typeof": {
        "Buffer": "undefined",
        "DOMParser": "undefined",
        "TextDecoder": "undefined",
        "TextEncoder": "undefined",
        "URL": "undefined",
        "URLSearchParams": "undefined",
        "XMLSerializer": "undefined",
        "atob": "undefined",
        "btoa": "undefined",
        "clearInterval": "undefined",
        "clearTimeout": "undefined",
        "fetch": "undefined",
        "globalThis": "object",
        "queueMicrotask": "undefined",
        "setInterval": "undefined",
        "setTimeout": "undefined",
        "structuredClone": "undefined"
    }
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

Every browser and Node global the probe read is `undefined` in a 2.1 RESTlet, except `globalThis`, which is an object. `typeof` never throws on an undeclared name, so these are not partial objects: the names are not declared, and code that calls one (`btoa(x)`, `new TextEncoder()`, `setTimeout(f, 0)`) throws a `ReferenceError` at runtime. No call was made, because the probe calls a global only when it is a function and none was.

This matches what the sources say. The SAFE guide and Oracle's FAQ already back `noBrowserGlobals` for the DOM names; #52 to #55 asked for `fetch`, the encoding globals, the XML globals and the timers on the premise that they are missing server-side, and the probe confirms each one. The package guide had already recorded the timers as undefined in a RESTlet at 2026.2. `TextDecoder`, `URL`, `queueMicrotask`, `structuredClone` and the `clear*` timers were read too and are missing as well.

Tested in a RESTlet only. Other server script types run on the same engine, but they were not read.

## Decision

`noBrowserGlobals` (`error`, `recommended`) now also reports each global the probe shows missing: `atob`, `btoa`, `Buffer`, `TextEncoder`, `TextDecoder` (use `N/encode`), `DOMParser`, `XMLSerializer` (use `N/xml`), `setTimeout`, `setInterval`, `clearTimeout`, `clearInterval` (use `N/task` to schedule a script), `queueMicrotask`, `structuredClone` and `URL` (no `N/` replacement, so the message only says the name does not exist). `fetch` and `XMLHttpRequest` now point to `N/https`. `globalThis` exists, so it is not reported. The rule's source comment cites this page.
