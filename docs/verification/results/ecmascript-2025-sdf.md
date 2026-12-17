# ECMAScript 2023 to 2025 written in a 2.1 file: SDF validation, deploy and run

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: four 2.1 Suitelets in a throwaway SDF project, run through SuiteCloud `project:validate` and `project:deploy`, then opened with a same-origin `fetch` in the logged-in browser session; everything deleted afterwards
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#232](https://github.com/nemchik/biome-plugin-suitescript/issues/232) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192))

[ecmascript-level](ecmascript-level.md) compiled the newest syntax from strings at run time, so it left open whether SDF validation accepts that syntax **written in the file**. This page writes it in the file and adds the ES2023 to ES2025 built-ins and two ES2026 ones.

## Test

Three Suitelets each hold one regex literal at module scope, so a file the validator or the engine rejects cannot run at all. The `v` flag (ES2024):

```js
/**
 * Check 2 (#232): ES2024 regex v flag as a literal in a 2.1 file.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
    const re = /[\p{L}--[a-z]]/v;
    const onRequest = (context) => {
        context.response.write(
            JSON.stringify({
                source: re.source,
                flags: re.flags,
                test: re.test("A") + "/" + re.test("a"),
            }),
        );
    };
    return { onRequest };
});
```

The other two are the same file with `const re = /(?<y>\d{4})-\d{2}|\d{2}-(?<y>\d{4})/;` (duplicate named groups, ES2025; `test: re.exec("12-2025").groups.y`) and `const re = /(?i:a)b/;` (regex modifiers, ES2025; `test: re.test("Ab") + "/" + re.test("AB")`).

The fourth calls the built-ins:

```js
/**
 * Check 2 (#232): ES2023 to ES2025 built-ins at runtime in a 2.1 Suitelet.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
    const onRequest = (context) => {
        const out = {
            engine: {
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            },
        };
        const t = (k, f) => {
            try {
                out[k] = f();
            } catch (e) {
                out[k] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        t("ES2023 Array.prototype.toSorted", () => [3, 1, 2].toSorted());
        t("ES2023 Array.prototype.toReversed", () => [1, 2, 3].toReversed());
        t("ES2023 Array.prototype.with", () => [1, 2, 3].with(1, 9));
        t("ES2023 Array.prototype.findLast", () =>
            [1, 2, 3].findLast((x) => x < 3),
        );
        t("ES2024 Object.groupBy", () =>
            Object.groupBy([1, 2, 3, 4], (x) => (x % 2 ? "odd" : "even")),
        );
        t("ES2024 Map.groupBy", () => [
            ...Map.groupBy([1, 2, 3], (x) => x % 2).entries(),
        ]);
        t("ES2024 Promise.withResolvers", () => typeof Promise.withResolvers);
        t("ES2024 String.prototype.isWellFormed", () => "ab".isWellFormed());
        t(
            "ES2024 ArrayBuffer.prototype.transfer",
            () => typeof ArrayBuffer.prototype.transfer,
        );
        t("ES2024 RegExp v flag (constructor)", () =>
            new RegExp("[\\p{L}--[a-z]]", "v").test("A"),
        );
        t("ES2025 Set.prototype.union", () => [
            ...new Set([1, 2]).union(new Set([2, 3])),
        ]);
        t("ES2025 Set.prototype.intersection", () => [
            ...new Set([1, 2]).intersection(new Set([2, 3])),
        ]);
        t("ES2025 Iterator.from + map + toArray", () =>
            Iterator.from([1, 2])
                .map((x) => x * 2)
                .toArray(),
        );
        t("ES2025 Promise.try", () => typeof Promise.try);
        t("ES2025 RegExp.escape", () => typeof RegExp.escape);
        t("ES2025 Float16Array", () => typeof Float16Array);
        t(
            "ES2025 duplicate named groups (constructor)",
            () =>
                new RegExp("(?<y>\\d{4})-\\d{2}|\\d{2}-(?<y>\\d{4})").exec(
                    "12-2025",
                ).groups.y,
        );
        t("ES2025 regex modifiers (constructor)", () =>
            new RegExp("(?i:a)b").test("Ab"),
        );
        t("ES2026 Error.isError", () => typeof Error.isError);
        t("ES2026 Math.sumPrecise", () => typeof Math.sumPrecise);
        t("ES2022 Array.prototype.at", () => [1, 2, 3].at(-1));
        t("ES2022 Object.hasOwn", () => Object.hasOwn({ a: 1 }, "a"));
        t("structuredClone", () => typeof structuredClone);
        context.response.write(JSON.stringify(out));
    };
    return { onRequest };
});
```

## Results

SDF (both commands, the whole project including these four script objects):

```text
VALIDATE SUMMARY
Status: SUCCESS
Validation Results: 0 error(s), 3 warning(s)

DEPLOY SUMMARY
Status: SUCCESS
Validation Results: 0 error(s), 3 warning(s)
```

The three warnings were on other objects of the project (the 2.0 sunset warning on two 2.0 scripts, and a custom record type).

Runtime (each HTTP 200):

```text
syn_v:   {"source":"[\\p{L}--[a-z]]","flags":"v","test":"true/false"}
syn_dup: {"source":"(?<y>\\d{4})-\\d{2}|\\d{2}-(?<y>\\d{4})","flags":"","test":"2025"}
syn_mod: {"source":"(?i:a)b","flags":"","test":"true/false"}
```

```json
{
    "engine": { "promise": "function", "toSource": "undefined" },
    "ES2023 Array.prototype.toSorted": [1, 2, 3],
    "ES2023 Array.prototype.toReversed": [3, 2, 1],
    "ES2023 Array.prototype.with": [1, 9, 3],
    "ES2023 Array.prototype.findLast": 2,
    "ES2024 Object.groupBy": { "odd": [1, 3], "even": [2, 4] },
    "ES2024 Map.groupBy": [[1, [1, 3]], [0, [2]]],
    "ES2024 Promise.withResolvers": "function",
    "ES2024 String.prototype.isWellFormed": true,
    "ES2024 ArrayBuffer.prototype.transfer": "function",
    "ES2024 RegExp v flag (constructor)": true,
    "ES2025 Set.prototype.union": [1, 2, 3],
    "ES2025 Set.prototype.intersection": [2],
    "ES2025 Iterator.from + map + toArray": [2, 4],
    "ES2025 Promise.try": "function",
    "ES2025 RegExp.escape": "function",
    "ES2025 Float16Array": "function",
    "ES2025 duplicate named groups (constructor)": "2025",
    "ES2025 regex modifiers (constructor)": true,
    "ES2026 Error.isError": "undefined",
    "ES2026 Math.sumPrecise": "undefined",
    "ES2022 Array.prototype.at": 3,
    "ES2022 Object.hasOwn": true,
    "structuredClone": "undefined"
}
```

## Explanation

SDF validation and deploy accept ES2024 and ES2025 syntax written in a 2.1 file (the regex `v` flag, duplicate named groups, regex modifiers), and the 2.1 engine runs it. Together with [ecmascript-level](ecmascript-level.md), the 2.1 server engine at 2026.2 has full ECMAScript 2025 as sampled, syntax and built-ins.

It stops there: ES2026's `Error.isError` and `Math.sumPrecise` are absent (`undefined`). `structuredClone`, a web platform API rather than ECMAScript, is absent too, so server code cannot use it to deep-copy.

Not tested: every ES2025 feature (a sample per edition), File Cabinet UI upload of such a file (only SDF), and client scripts, whose level is the user's browser.

## Decision

No rule. The maintainer decided (2026-12-16, spec #192) to record `Error.isError` and `Math.sumPrecise` as absent without a rule: no source recommends them and Biome does not report them. [ecmascript-level](ecmascript-level.md) and [the 2.0 vs 2.1 research page](../../research/suitescript-2-0-vs-2-1.md) point here for upload validation.
