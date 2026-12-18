# `JSON.parse` of invalid JSON in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the verification runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/json-parse-invalid.js](../../../verification/probes/json-parse-invalid.js)
- **Contradictions settled:** none
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

```js
/**
 * Does `JSON.parse` reject invalid JSON in a 2.1 server script, and with what
 * error? Oracle's 2.0/2.1 differences page says 2.0 accepts a trailing comma
 * and 2.1 throws, and that the SyntaxError text changes (D-03 in
 * docs/research/suitescript-2-0-vs-2-1.md). This settles the 2.1 side; the
 * 2.0 side needs a 2.0 entry point (see engine-tagged-2-0).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noInvalidJsonLiteral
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
        for (const text of [
            '{"a": 1}',
            '{"a": 1, }',
            "[1, 2, ]",
            "{'a': 1}",
            "{a: 1}",
            "b",
            "",
            "01",
        ]) {
            t(`JSON.parse(${JSON.stringify(text)})`, () => JSON.parse(text));
        }
        return result;
    },
}));
```

## Results

```json
{
    "JSON.parse(\"\")": "THROWS: SyntaxError: Unexpected end of JSON input",
    "JSON.parse(\"01\")": "THROWS: SyntaxError: octal and hexadecimal not allowed at position 2",
    "JSON.parse(\"[1, 2, ]\")": "THROWS: SyntaxError: Unexpected token ] in JSON at position 7",
    "JSON.parse(\"b\")": "THROWS: SyntaxError: Unexpected token b in JSON at position 0",
    "JSON.parse(\"{'a': 1}\")": "THROWS: SyntaxError: Unexpected token ' in JSON at position 1",
    "JSON.parse(\"{\\\"a\\\": 1, }\")": "THROWS: SyntaxError: Unexpected token } in JSON at position 9",
    "JSON.parse(\"{\\\"a\\\": 1}\")": {
        "a": 1
    },
    "JSON.parse(\"{a: 1}\")": "THROWS: SyntaxError: Unexpected token a in JSON at position 1",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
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

Every invalid input throws `SyntaxError` in 2.1: a trailing comma in an object or an array, single-quoted and unquoted keys, a bare word, an empty string and a leading zero. Valid JSON parses. This is the 2.1 side of Oracle's [Invalid JSON Parsing](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_158755281853.html) page (D-03 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)). Whether 2.0 accepted a trailing comma was not observed: it needs a 2.0 entry point, and it does not change what a 2.1 script does.

## Decision

`noInvalidJsonLiteral` stays `error` in `recommended`: a literal it reports throws in 2.1. Its comment now cites this page.
