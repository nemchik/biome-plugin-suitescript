# Which browser and Node globals a RESTlet lacks

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-22
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet, `@NApiVersion 2.1` (the engine check reports 2.1)
- **Probe:** [verification/probes/server-globals-browser-node.js](../../../verification/probes/server-globals-browser-node.js)
- **Contradictions settled:** none
- **Issue:** [#310](https://github.com/nemchik/biome-plugin-suitescript/issues/310) (spec [#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305), for [#311](https://github.com/nemchik/biome-plugin-suitescript/issues/311))

## Test

```js
/**
 * Which browser and Node globals does a 2.1 server script lack? #311 makes the
 * rule report every name this shows missing (spec #305). It reads `typeof` for
 * each name `noBrowserGlobals` reports now, the names #310 lists, `console`,
 * and other browser and Node globals that TypeScript's DOM and Node types let
 * compile. server-globals read the first of them in a RESTlet only; the
 * Suitelet half of this probe is server-globals-browser-node-suitelet, and
 * `test/probes.test.ts` checks both read the same names.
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

        // Each name is written out, so a binding that is not a property of
        // `globalThis` counts too. Each read has its own function, so one that
        // throws cannot hide the rest.
        const controls = {
            Array: () => typeof Array,
            globalThis: () => typeof globalThis,
            JSON: () => typeof JSON,
            log: () => typeof log,
            Map: () => typeof Map,
            Math: () => typeof Math,
            Object: () => typeof Object,
            Promise: () => typeof Promise,
            util: () => typeof util,
        };
        const browser = {
            AbortController: () => typeof AbortController,
            AbortSignal: () => typeof AbortSignal,
            Audio: () => typeof Audio,
            addEventListener: () => typeof addEventListener,
            alert: () => typeof alert,
            atob: () => typeof atob,
            Blob: () => typeof Blob,
            BroadcastChannel: () => typeof BroadcastChannel,
            blur: () => typeof blur,
            btoa: () => typeof btoa,
            CompressionStream: () => typeof CompressionStream,
            Crypto: () => typeof Crypto,
            CryptoKey: () => typeof CryptoKey,
            CSS: () => typeof CSS,
            CustomEvent: () => typeof CustomEvent,
            caches: () => typeof caches,
            cancelAnimationFrame: () => typeof cancelAnimationFrame,
            cancelIdleCallback: () => typeof cancelIdleCallback,
            clearInterval: () => typeof clearInterval,
            clearTimeout: () => typeof clearTimeout,
            close: () => typeof close,
            confirm: () => typeof confirm,
            console: () => typeof console,
            cookieStore: () => typeof cookieStore,
            createImageBitmap: () => typeof createImageBitmap,
            crypto: () => typeof crypto,
            customElements: () => typeof customElements,
            DecompressionStream: () => typeof DecompressionStream,
            DOMException: () => typeof DOMException,
            DOMParser: () => typeof DOMParser,
            Document: () => typeof Document,
            DocumentFragment: () => typeof DocumentFragment,
            devicePixelRatio: () => typeof devicePixelRatio,
            dispatchEvent: () => typeof dispatchEvent,
            document: () => typeof document,
            Element: () => typeof Element,
            Event: () => typeof Event,
            EventSource: () => typeof EventSource,
            EventTarget: () => typeof EventTarget,
            event: () => typeof event,
            File: () => typeof File,
            FileList: () => typeof FileList,
            FileReader: () => typeof FileReader,
            FormData: () => typeof FormData,
            fetch: () => typeof fetch,
            focus: () => typeof focus,
            frames: () => typeof frames,
            getComputedStyle: () => typeof getComputedStyle,
            getSelection: () => typeof getSelection,
            Headers: () => typeof Headers,
            HTMLElement: () => typeof HTMLElement,
            history: () => typeof history,
            Image: () => typeof Image,
            IntersectionObserver: () => typeof IntersectionObserver,
            indexedDB: () => typeof indexedDB,
            innerHeight: () => typeof innerHeight,
            innerWidth: () => typeof innerWidth,
            localStorage: () => typeof localStorage,
            location: () => typeof location,
            MessageChannel: () => typeof MessageChannel,
            MessageEvent: () => typeof MessageEvent,
            MessagePort: () => typeof MessagePort,
            MutationObserver: () => typeof MutationObserver,
            matchMedia: () => typeof matchMedia,
            Node: () => typeof Node,
            NodeList: () => typeof NodeList,
            Notification: () => typeof Notification,
            name: () => typeof name,
            navigator: () => typeof navigator,
            Option: () => typeof Option,
            open: () => typeof open,
            opener: () => typeof opener,
            origin: () => typeof origin,
            PerformanceObserver: () => typeof PerformanceObserver,
            parent: () => typeof parent,
            performance: () => typeof performance,
            postMessage: () => typeof postMessage,
            print: () => typeof print,
            prompt: () => typeof prompt,
            queueMicrotask: () => typeof queueMicrotask,
            ReadableStream: () => typeof ReadableStream,
            Request: () => typeof Request,
            ResizeObserver: () => typeof ResizeObserver,
            Response: () => typeof Response,
            removeEventListener: () => typeof removeEventListener,
            reportError: () => typeof reportError,
            requestAnimationFrame: () => typeof requestAnimationFrame,
            requestIdleCallback: () => typeof requestIdleCallback,
            SharedWorker: () => typeof SharedWorker,
            SubtleCrypto: () => typeof SubtleCrypto,
            screen: () => typeof screen,
            scrollBy: () => typeof scrollBy,
            scrollTo: () => typeof scrollTo,
            self: () => typeof self,
            sessionStorage: () => typeof sessionStorage,
            setInterval: () => typeof setInterval,
            setTimeout: () => typeof setTimeout,
            stop: () => typeof stop,
            structuredClone: () => typeof structuredClone,
            TextDecoder: () => typeof TextDecoder,
            TextDecoderStream: () => typeof TextDecoderStream,
            TextEncoder: () => typeof TextEncoder,
            TextEncoderStream: () => typeof TextEncoderStream,
            TransformStream: () => typeof TransformStream,
            top: () => typeof top,
            URL: () => typeof URL,
            URLPattern: () => typeof URLPattern,
            URLSearchParams: () => typeof URLSearchParams,
            WebAssembly: () => typeof WebAssembly,
            WebSocket: () => typeof WebSocket,
            Worker: () => typeof Worker,
            WritableStream: () => typeof WritableStream,
            window: () => typeof window,
            XMLHttpRequest: () => typeof XMLHttpRequest,
            XMLSerializer: () => typeof XMLSerializer,
            XPathEvaluator: () => typeof XPathEvaluator,
            XPathResult: () => typeof XPathResult,
            XSLTProcessor: () => typeof XSLTProcessor,
        };
        const node = {
            __dirname: () => typeof __dirname,
            __filename: () => typeof __filename,
            Buffer: () => typeof Buffer,
            clearImmediate: () => typeof clearImmediate,
            exports: () => typeof exports,
            global: () => typeof global,
            module: () => typeof module,
            process: () => typeof process,
            setImmediate: () => typeof setImmediate,
        };
        const read = (reads) => {
            const out = {};
            for (const name of Object.keys(reads)) {
                try {
                    out[name] = reads[name]();
                } catch (e) {
                    out[name] = `THROWS: ${e.name}: ${e.message}`;
                }
            }
            return out;
        };
        // The positive controls must exist and the made-up name must not, or the
        // rest is no evidence.
        t("controls that must exist", () => read(controls));
        t("control that must not exist", () => typeof ssvNoSuchGlobal);
        t("browser", () => read(browser));
        t("node", () => read(node));

        const all = { ...read(browser), ...read(node) };
        const names = Object.keys(all).sort();
        t("missing", () => names.filter((name) => all[name] === "undefined"));
        // A declared name that holds undefined reads as undefined but does not
        // throw when used, so it is not missing.
        t("undefined but declared", () =>
            names.filter(
                (name) => all[name] === "undefined" && name in globalThis,
            ),
        );
        // Member names only, never a value: they tell a real API from a stub.
        t("present, with own member names", () => {
            const out = {};
            for (const name of names.filter((n) => all[n] !== "undefined")) {
                try {
                    const value = globalThis[name];
                    out[name] =
                        value === undefined || value === null
                            ? `globalThis.${name} is ${value}`
                            : Object.getOwnPropertyNames(Object(value))
                                  .sort()
                                  .slice(0, 30);
                } catch (e) {
                    out[name] = `THROWS: ${e.name}: ${e.message}`;
                }
            }
            return out;
        });
        return result;
    },
}));
```

## Results

```json
{
    "browser": {
        "AbortController": "undefined",
        "AbortSignal": "undefined",
        "Audio": "undefined",
        "Blob": "undefined",
        "BroadcastChannel": "undefined",
        "CSS": "undefined",
        "CompressionStream": "undefined",
        "Crypto": "undefined",
        "CryptoKey": "undefined",
        "CustomEvent": "undefined",
        "DOMException": "undefined",
        "DOMParser": "undefined",
        "DecompressionStream": "undefined",
        "Document": "undefined",
        "DocumentFragment": "undefined",
        "Element": "undefined",
        "Event": "undefined",
        "EventSource": "undefined",
        "EventTarget": "undefined",
        "File": "undefined",
        "FileList": "undefined",
        "FileReader": "undefined",
        "FormData": "undefined",
        "HTMLElement": "undefined",
        "Headers": "undefined",
        "Image": "undefined",
        "IntersectionObserver": "undefined",
        "MessageChannel": "undefined",
        "MessageEvent": "undefined",
        "MessagePort": "undefined",
        "MutationObserver": "undefined",
        "Node": "undefined",
        "NodeList": "undefined",
        "Notification": "undefined",
        "Option": "undefined",
        "PerformanceObserver": "undefined",
        "ReadableStream": "undefined",
        "Request": "undefined",
        "ResizeObserver": "undefined",
        "Response": "undefined",
        "SharedWorker": "undefined",
        "SubtleCrypto": "undefined",
        "TextDecoder": "undefined",
        "TextDecoderStream": "undefined",
        "TextEncoder": "undefined",
        "TextEncoderStream": "undefined",
        "TransformStream": "undefined",
        "URL": "undefined",
        "URLPattern": "undefined",
        "URLSearchParams": "undefined",
        "WebAssembly": "undefined",
        "WebSocket": "undefined",
        "Worker": "undefined",
        "WritableStream": "undefined",
        "XMLHttpRequest": "undefined",
        "XMLSerializer": "undefined",
        "XPathEvaluator": "undefined",
        "XPathResult": "undefined",
        "XSLTProcessor": "undefined",
        "addEventListener": "undefined",
        "alert": "function",
        "atob": "undefined",
        "blur": "undefined",
        "btoa": "undefined",
        "caches": "undefined",
        "cancelAnimationFrame": "undefined",
        "cancelIdleCallback": "undefined",
        "clearInterval": "undefined",
        "clearTimeout": "undefined",
        "close": "undefined",
        "confirm": "function",
        "console": "undefined",
        "cookieStore": "undefined",
        "createImageBitmap": "undefined",
        "crypto": "undefined",
        "customElements": "undefined",
        "devicePixelRatio": "undefined",
        "dispatchEvent": "undefined",
        "document": "undefined",
        "event": "undefined",
        "fetch": "undefined",
        "focus": "undefined",
        "frames": "undefined",
        "getComputedStyle": "undefined",
        "getSelection": "undefined",
        "history": "undefined",
        "indexedDB": "undefined",
        "innerHeight": "undefined",
        "innerWidth": "undefined",
        "localStorage": "undefined",
        "location": "undefined",
        "matchMedia": "undefined",
        "name": "undefined",
        "navigator": "undefined",
        "open": "undefined",
        "opener": "undefined",
        "origin": "undefined",
        "parent": "undefined",
        "performance": "undefined",
        "postMessage": "undefined",
        "print": "function",
        "prompt": "function",
        "queueMicrotask": "undefined",
        "removeEventListener": "undefined",
        "reportError": "undefined",
        "requestAnimationFrame": "undefined",
        "requestIdleCallback": "undefined",
        "screen": "undefined",
        "scrollBy": "undefined",
        "scrollTo": "undefined",
        "self": "undefined",
        "sessionStorage": "undefined",
        "setInterval": "undefined",
        "setTimeout": "undefined",
        "stop": "undefined",
        "structuredClone": "undefined",
        "top": "undefined",
        "window": "undefined"
    },
    "control that must not exist": "undefined",
    "controls that must exist": {
        "Array": "function",
        "JSON": "object",
        "Map": "function",
        "Math": "object",
        "Object": "function",
        "Promise": "function",
        "globalThis": "object",
        "log": "object",
        "util": "object"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "missing": [
        "AbortController",
        "AbortSignal",
        "Audio",
        "Blob",
        "BroadcastChannel",
        "Buffer",
        "CSS",
        "CompressionStream",
        "Crypto",
        "CryptoKey",
        "CustomEvent",
        "DOMException",
        "DOMParser",
        "DecompressionStream",
        "Document",
        "DocumentFragment",
        "Element",
        "Event",
        "EventSource",
        "EventTarget",
        "File",
        "FileList",
        "FileReader",
        "FormData",
        "HTMLElement",
        "Headers",
        "Image",
        "IntersectionObserver",
        "MessageChannel",
        "MessageEvent",
        "MessagePort",
        "MutationObserver",
        "Node",
        "NodeList",
        "Notification",
        "Option",
        "PerformanceObserver",
        "ReadableStream",
        "Request",
        "ResizeObserver",
        "Response",
        "SharedWorker",
        "SubtleCrypto",
        "TextDecoder",
        "TextDecoderStream",
        "TextEncoder",
        "TextEncoderStream",
        "TransformStream",
        "URL",
        "URLPattern",
        "URLSearchParams",
        "WebAssembly",
        "WebSocket",
        "Worker",
        "WritableStream",
        "XMLHttpRequest",
        "XMLSerializer",
        "XPathEvaluator",
        "XPathResult",
        "XSLTProcessor",
        "__dirname",
        "__filename",
        "addEventListener",
        "atob",
        "blur",
        "btoa",
        "caches",
        "cancelAnimationFrame",
        "cancelIdleCallback",
        "clearImmediate",
        "clearInterval",
        "clearTimeout",
        "close",
        "console",
        "cookieStore",
        "createImageBitmap",
        "crypto",
        "customElements",
        "devicePixelRatio",
        "dispatchEvent",
        "document",
        "event",
        "exports",
        "fetch",
        "focus",
        "frames",
        "getComputedStyle",
        "getSelection",
        "global",
        "history",
        "indexedDB",
        "innerHeight",
        "innerWidth",
        "localStorage",
        "location",
        "matchMedia",
        "module",
        "name",
        "navigator",
        "open",
        "opener",
        "origin",
        "parent",
        "performance",
        "postMessage",
        "process",
        "queueMicrotask",
        "removeEventListener",
        "reportError",
        "requestAnimationFrame",
        "requestIdleCallback",
        "screen",
        "scrollBy",
        "scrollTo",
        "self",
        "sessionStorage",
        "setImmediate",
        "setInterval",
        "setTimeout",
        "stop",
        "structuredClone",
        "top",
        "window"
    ],
    "node": {
        "Buffer": "undefined",
        "__dirname": "undefined",
        "__filename": "undefined",
        "clearImmediate": "undefined",
        "exports": "undefined",
        "global": "undefined",
        "module": "undefined",
        "process": "undefined",
        "setImmediate": "undefined"
    },
    "present, with own member names": {
        "alert": [
            "arguments",
            "caller",
            "isNextAlert",
            "length",
            "name",
            "prototype"
        ],
        "confirm": ["arguments", "caller", "length", "name", "prototype"],
        "print": ["length", "name"],
        "prompt": ["arguments", "caller", "length", "name", "prototype"]
    },
    "undefined but declared": []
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

Of the 127 names read, 123 are `undefined` in a 2.1 RESTlet and 4 are functions. The controls hold: every global that must exist does, and the made-up name reads `undefined`. None of the 123 is a property of `globalThis` either, so using one should throw a `ReferenceError`: [server-console](server-console.md) and [server-alert-call](server-alert-call.md) show that for `console` and `fetch`, and it is inferred for the rest. A second run gave the same result.

- **Missing:** the 123 names under `missing`. They include `console`, all nine names #310 lists (`location`, `FormData`, `Blob`, `Headers`, `AbortController`, `performance`, `process`, `crypto` and `setImmediate`) and 22 of the 23 names `noBrowserGlobals` reports now.
- **Present:** `alert`, `confirm`, `prompt` and `print`. `noBrowserGlobals` reports `alert` with "does not exist in server scripts", which this shows is wrong. [server-globals](server-globals.md) did not read `alert`. [rhino-leftovers](rhino-leftovers.md) had already found `print` in 2.1. [server-alert-call](server-alert-call.md) calls the four: none throws.

[server-globals-browser-node-suitelet](server-globals-browser-node-suitelet.md) reads the same names in a Suitelet and gives the same result. Map/Reduce, Scheduled and User Event scripts were not tested, because the runner cannot host them.

## Decision

Evidence for #311, which changes the rule. The 123 missing names may be reported. Doing so in the script types not tested is an extrapolation (unverified): they run the same 2.1 engine. `confirm`, `prompt` and `print` must not be reported as missing, and neither may `alert`, which the rule reports now. No rule changed here.
