# `new URL` and `new URLSearchParams` in a RESTlet

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/url-constructors.js](../../../verification/probes/url-constructors.js)
- **Contradictions settled:** C-058
- **Issue:** none

## Test

```js
/**
 * What do `new URL(...)` and `new URLSearchParams(...)` do in a RESTlet? The
 * OWASP skill's server samples marked GOOD use both. server-globals and
 * server-globals-browser-node read `typeof` of each as "undefined"; the error
 * a call gives was only seen for `console` and `fetch`.
 *
 * Each case reports the value it gave, or the error's name, its message and
 * whether it is a ReferenceError. Controls: a constructor that exists, which
 * must work, and a made-up one, whose error shows what a missing name gives.
 * url-constructors-suitelet asks the same in a Suitelet.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noUnavailableServerGlobals
 */
define([], () => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = { returned: fn() };
            } catch (e) {
                result[key] = {
                    isReferenceError: e instanceof ReferenceError,
                    message: e?.message,
                    name: e?.name,
                };
            }
        };
        t("control that must work: new Map", () => new Map([["a", 1]]).size);
        t("control that must fail: a made-up constructor", () =>
            String(new SsvNoSuchConstructor("a")),
        );
        t("new URL", () => new URL("https://example.com/").hostname);
        t("new URLSearchParams", () =>
            new URLSearchParams({ a: "b" }).toString(),
        );
        return result;
    },
}));
```

## Results

```json
{
    "control that must fail: a made-up constructor": {
        "isReferenceError": true,
        "message": "SsvNoSuchConstructor is not defined",
        "name": "ReferenceError"
    },
    "control that must work: new Map": {
        "returned": 1
    },
    "new URL": {
        "isReferenceError": true,
        "message": "URL is not defined",
        "name": "ReferenceError"
    },
    "new URLSearchParams": {
        "isReferenceError": true,
        "message": "URLSearchParams is not defined",
        "name": "ReferenceError"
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

Both constructors throw a `ReferenceError` in a 2.1 RESTlet: "URL is not defined" and "URLSearchParams is not defined", the error the made-up constructor gives. The working control shows that `new` itself is fine. [server-globals](server-globals.md) and [server-globals-browser-node](server-globals-browser-node.md) had read `typeof` only.

The SAFE guide's pitfall 52 is right that `URLSearchParams` is not available in server scripts. It does not name `URL`, which is missing too. The OWASP skill's server samples marked GOOD that call either one fail at that line. Where the sample wraps the call in a `try`, the `catch` runs for every URL, valid or not (inferred from the error, the samples were not run).

[url-constructors-suitelet](url-constructors-suitelet.md) gives the same result in a Suitelet. Scheduled, Map/Reduce, User Event and the other server script types were not tested.

## Decision

No rule changes what it reports; this page is recorded as evidence. C-058 is added and verified. `noUnavailableServerGlobals` already reports both names, and its message does not change; its source comment now says the error was seen for these two as well. [url-host-regex](url-host-regex.md) tests a replacement.
