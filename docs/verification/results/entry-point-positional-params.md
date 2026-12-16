# Positional parameters on an entry point

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed Suitelet, a hand check (not a runner probe): a 2.1 Suitelet deployed with SDF (status Testing), opened from the browser session with a same-origin request
- **Contradictions settled:** none
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the script declares `@NApiVersion 2.1`.

## Test

The Suitelet declares `onRequest` with the 1.0 `(request, response)` signature and reports what it gets:

```js
/**
 * #225 (noEntryPointPositionalParams, #234): does NetSuite pass a 2.1
 * Suitelet's onRequest a second argument? Expected: one context object, so
 * `second` is undefined and second.write throws a TypeError.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest: function (first, second) {
        const out = {};
        const t = (k, f) => {
            try {
                out[k] = f();
            } catch (e) {
                out[k] = "THROWS: " + e.name + ": " + e.message;
            }
        };
        const args = arguments;
        t("argumentsLength", () => args.length);
        t("firstKeys", () =>
            first && typeof first === "object"
                ? Object.keys(first).sort()
                : typeof first,
        );
        t("secondType", () => typeof second);
        t("firstResponseType", () => typeof (first && first.response));
        t("positionalWrite", () => {
            second.write("x");
            return "ok";
        });
        const body = JSON.stringify(out, null, 1);
        try {
            first.response.write(body);
        } catch (e) {
            second.write(body);
        }
    },
}));
```

## Results

Recorded by hand from the response body (the raw page was not kept):

- `argumentsLength`: 1
- `firstKeys`: `request`, `response` (the context object)
- `secondType`: `undefined`
- `positionalWrite`: `THROWS: TypeError: Cannot read property 'write' of undefined`

## Explanation

A 2.1 entry point gets one argument, the context object. A second parameter is always `undefined`, so 1.0-style code that writes to `response` throws a `TypeError` on the first use. This is what Oracle's upgrade skill says: "All entry points receive a context object: Not individual parameters" (`references/conversion-guide.md`), with the Suitelet's `(request, response)` becoming `(context)` with `.request` and `.response` (`references/script-type-changes.md`).

Only a Suitelet was run. Every 2.x entry point is documented with a single parameter, so the result is taken to hold for the other script types.

## Decision

`noEntryPointPositionalParams` is new (spec #192, user story 68): `error`, in `recommended`. It reports the second parameter of an entry point of the file's declared `@NScriptType` (by name, at module level). An untagged file is not checked, since its type would be a guess (ADR 0005).
