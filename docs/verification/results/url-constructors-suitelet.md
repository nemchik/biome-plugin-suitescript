# `new URL` and `new URLSearchParams` in a Suitelet

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner)
- **Script type:** Suitelet
- **Probe:** [verification/probes/url-constructors-suitelet.js](../../../verification/probes/url-constructors-suitelet.js)
- **Contradictions settled:** C-058
- **Issue:** none

## Test

```js
/**
 * What do `new URL(...)` and `new URLSearchParams(...)` do in a Suitelet? The
 * OWASP skill's server samples marked GOOD use both. server-globals and
 * server-globals-browser-node read `typeof` of each as "undefined"; the error
 * a call gives was only seen for `console` and `fetch`.
 *
 * Each case reports the value it gave, or the error's name, its message and
 * whether it is a ReferenceError. Controls: a constructor that exists, which
 * must work, and a made-up one, whose error shows what a missing name gives.
 * url-constructors asks the same in a RESTlet.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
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

A 2.1 Suitelet gives the same result as a 2.1 RESTlet ([url-constructors](url-constructors.md), which explains it): both constructors throw a `ReferenceError`, as the made-up one does.

Scheduled, Map/Reduce, User Event and the other server script types were not tested.

## Decision

As on [url-constructors](url-constructors.md): C-058 is verified, no rule changes what it reports, and this page is recorded as evidence.
