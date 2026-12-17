# ECMAScript level of a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/ecmascript-level.js](../../../verification/probes/ecmascript-level.js)
- **Contradictions settled:** none
- **Issue:** #232 (spec #192, user story 20)

## Test

```js
/**
 * Which ECMAScript level does a 2.1 server script support? Oracle's SuiteScript
 * 2.1 reserved-words subsection says 2.1 "supports a newer ECMAScript version
 * (ECMAScript 2023)" (spec #192, user story 20). Built-ins are read with
 * `typeof`. Syntax is compiled from a string with `new Function`, never
 * written in this file: syntax the engine rejects in a probe file fails the
 * whole deploy. The first keys say whether `Function` and `eval` compile code
 * at all; if not, every syntax key reports the same error and the syntax
 * level needs a hand check.
 *
 * No rule or contradiction yet: #232 records it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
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
        t("Function compiles", () => new Function("return 1")());
        // biome-ignore lint/security/noGlobalEval: the probe asks whether eval runs at all.
        t("eval compiles", () => eval("1 + 1"));
        t("Graal.versionECMAScript", () =>
            typeof Graal === "object" ? Graal.versionECMAScript : "no Graal",
        );

        // Syntax, by the edition that introduced it. Each body returns a value.
        const syntax = {
            "2015 arrow": "return (() => 1)()",
            "2015 class": "class A { m() { return 1 } } return new A().m()",
            "2015 destructuring": "const { a } = { a: 1 }; return a",
            "2016 exponent": "return 2 ** 3",
            "2017 async function": "async function f() {} return typeof f",
            "2017 trailing comma in parameters":
                "function f(a,) { return a } return f(1)",
            "2018 async generator": "async function* g() {} return typeof g",
            "2018 object spread": "return ({ ...{ a: 1 } }).a",
            "2018 regex dotAll flag": "return /a.b/s.test('a\\nb')",
            "2018 regex lookbehind": "return /(?<=a)b/.test('ab')",
            "2018 regex named groups": "return /(?<y>\\d)/.exec('1').groups.y",
            "2019 optional catch binding":
                "try { throw 1 } catch { return 'caught' }",
            "2020 BigInt literal": "return typeof 10n",
            "2020 nullish coalescing": "return null ?? 1",
            "2020 optional chaining": "return ({ a: { b: 1 } }).a?.b",
            "2021 logical assignment": "let a = 0; a ||= 1; return a",
            "2021 numeric separator": "return 1_000",
            "2022 class fields": "class A { x = 1 } return new A().x",
            "2022 class static block":
                "class A { static y; static { A.y = 1 } } return A.y",
            "2022 private field in":
                "class A { #p = 1; static has(o) { return #p in o } } return A.has(new A())",
            "2022 private methods":
                "class A { #m() { return 1 } n() { return this.#m() } } return new A().n()",
            "2024 regex v flag": "return /[\\p{L}--[a-z]]/v.test('A')",
            "2025 duplicate named groups":
                "return /(?<y>a)|(?<y>b)/.exec('b').groups.y",
            "2025 regex modifiers": "return /(?i:a)b/.test('Ab')",
        };
        for (const key of Object.keys(syntax)) {
            t(`syntax ${key}`, () => {
                const value = new Function(syntax[key])();
                return typeof value === "bigint" ? String(value) : value;
            });
        }

        // Built-ins, by the edition that introduced them.
        t("builtins", () => ({
            "2017 Object.entries": typeof Object.entries,
            "2017 String.prototype.padStart": typeof "".padStart,
            "2019 Array.prototype.flat": typeof [].flat,
            "2019 Object.fromEntries": typeof Object.fromEntries,
            "2020 BigInt": typeof BigInt,
            "2020 globalThis": typeof globalThis,
            "2020 Promise.allSettled": typeof Promise.allSettled,
            "2020 String.prototype.matchAll": typeof "".matchAll,
            "2021 Promise.any": typeof Promise.any,
            "2021 String.prototype.replaceAll": typeof "".replaceAll,
            "2021 WeakRef": typeof WeakRef,
            "2022 Array.prototype.at": typeof [].at,
            "2022 Error cause": (() => {
                try {
                    return new Error("m", { cause: 1 }).cause === 1;
                } catch (e) {
                    return `THROWS: ${e.name}`;
                }
            })(),
            "2022 Object.hasOwn": typeof Object.hasOwn,
            "2023 Array.prototype.findLast": typeof [].findLast,
            "2023 Array.prototype.toSorted": typeof [].toSorted,
            "2023 Array.prototype.with": typeof [].with,
            "2024 Map.groupBy": typeof Map.groupBy,
            "2024 Object.groupBy": typeof Object.groupBy,
            "2024 Promise.withResolvers": typeof Promise.withResolvers,
            "2024 String.prototype.isWellFormed": typeof "".isWellFormed,
            "2025 Float16Array": typeof Float16Array,
            "2025 Iterator": typeof Iterator,
            "2025 Promise.try": typeof Promise.try,
            "2025 RegExp.escape": typeof RegExp.escape,
            "2025 Set.prototype.union": typeof new Set().union,
        }));
        return result;
    },
}));
```

## Results

```json
{
    "Function compiles": 1,
    "Graal.versionECMAScript": "no Graal",
    "builtins": {
        "2017 Object.entries": "function",
        "2017 String.prototype.padStart": "function",
        "2019 Array.prototype.flat": "function",
        "2019 Object.fromEntries": "function",
        "2020 BigInt": "function",
        "2020 Promise.allSettled": "function",
        "2020 String.prototype.matchAll": "function",
        "2020 globalThis": "object",
        "2021 Promise.any": "function",
        "2021 String.prototype.replaceAll": "function",
        "2021 WeakRef": "function",
        "2022 Array.prototype.at": "function",
        "2022 Error cause": true,
        "2022 Object.hasOwn": "function",
        "2023 Array.prototype.findLast": "function",
        "2023 Array.prototype.toSorted": "function",
        "2023 Array.prototype.with": "function",
        "2024 Map.groupBy": "function",
        "2024 Object.groupBy": "function",
        "2024 Promise.withResolvers": "function",
        "2024 String.prototype.isWellFormed": "function",
        "2025 Float16Array": "function",
        "2025 Iterator": "function",
        "2025 Promise.try": "function",
        "2025 RegExp.escape": "function",
        "2025 Set.prototype.union": "function"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "eval compiles": 2,
    "syntax 2015 arrow": 1,
    "syntax 2015 class": 1,
    "syntax 2015 destructuring": 1,
    "syntax 2016 exponent": 8,
    "syntax 2017 async function": "function",
    "syntax 2017 trailing comma in parameters": 1,
    "syntax 2018 async generator": "function",
    "syntax 2018 object spread": 1,
    "syntax 2018 regex dotAll flag": true,
    "syntax 2018 regex lookbehind": true,
    "syntax 2018 regex named groups": "1",
    "syntax 2019 optional catch binding": "caught",
    "syntax 2020 BigInt literal": "bigint",
    "syntax 2020 nullish coalescing": 1,
    "syntax 2020 optional chaining": 1,
    "syntax 2021 logical assignment": 1,
    "syntax 2021 numeric separator": 1000,
    "syntax 2022 class fields": 1,
    "syntax 2022 class static block": 1,
    "syntax 2022 private field in": true,
    "syntax 2022 private methods": 1,
    "syntax 2024 regex v flag": true,
    "syntax 2025 duplicate named groups": "b",
    "syntax 2025 regex modifiers": true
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

`Function` and `eval` both compile code, so every syntax key below is a real parse by the 2.1 engine, not a repeat of one compile error. Every syntax feature and every built-in the probe tests works, from ECMAScript 2015 through ECMAScript 2025: class fields, static blocks, private methods and `#p in o` (2022), the regex `v` flag (2024), regex modifiers and duplicate named groups, `Iterator`, `Promise.try`, `RegExp.escape`, `Float16Array` and the `Set` methods (2025). None threw.

Oracle's reserved-words subsection of "Differences Between SuiteScript 2.0 and SuiteScript 2.1" says 2.1 "supports a newer ECMAScript version (ECMAScript 2023) than SuiteScript 2.0 (ECMAScript 5.1)". The engine supports at least that: what the probe tested from 2024 and 2025 works too. This is not a contradiction between sources (Oracle is the only source), only a page that understates the level at 2026.2.

What this does not show:

- **The engine's name.** There is no `Graal` global, so `Graal.versionECMAScript` cannot be read. The engine is told apart as 2.1 by `Promise` existing and `Object.prototype.toSource` not existing (as in [engine-untagged](engine-untagged.md)).
- **Completeness.** The probe tests a sample of each edition, not every feature. A feature not listed here is unverified.
- **Client scripts.** A client script runs in the user's browser, so its level is the browser's, not this one.
- **Upload validation.** The syntax is compiled from strings at run time. A later hand check wrote ES2024 and ES2025 regex syntax in 2.1 files: SDF validated, deployed and ran them, and it found ES2026's `Error.isError` and `Math.sumPrecise` absent ([ecmascript-2025-sdf](ecmascript-2025-sdf.md)). A static block written in a file was not tried.

## Decision

Record ECMAScript 2025 syntax and built-ins (as sampled) as working in a 2.1 server script at 2026.2, so a 2.1 server script may use them. No rule changes: no rule limits the ECMAScript level of a 2.1 file, and none is needed. Oracle's "ECMAScript 2023" stays as Oracle's claim in [the 2.0 vs 2.1 research page](../../research/suitescript-2-0-vs-2-1.md), which now points here. The probe's `result` is its expected output (`ecmascript-level.expect.json`), so a later run reports drift if the engine changes.
