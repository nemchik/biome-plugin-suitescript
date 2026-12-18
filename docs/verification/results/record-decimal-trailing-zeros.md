# `record.setValue` with a number written with trailing zeros, in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the verification runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/record-decimal-trailing-zeros.js](../../../verification/probes/record-decimal-trailing-zeros.js)
- **Contradictions settled:** none
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

```js
/**
 * What does `record.setValue` store for a number with trailing zeros in a 2.1
 * server script? Oracle's 2.0/2.1 differences page says `616.00` is stored as
 * a double (`616.0`) in 2.0 and as an integer (`616`) in 2.1 (D-10 in
 * docs/research/suitescript-2-0-vs-2-1.md). `616.00` and `616` are the same
 * JavaScript number, so the difference can only show where NetSuite turns
 * the number into text: the scratch record's `name` field, read back with
 * `getValue` and, as a separate case, `getText`.
 *
 * It writes nothing: the record is created in memory and never saved. It is a
 * writing probe only because `record.create` needs the scratch record type's
 * permission, which only a writing probe holds (package guide, The scratch
 * area).
 *
 * No rule or contradiction yet: the D-10 rule in #233's probe-blocked part
 * cites it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @tooling
 */
define(["N/record"], (record) => ({
    run(_params, context) {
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
        let rec;
        t("record.create (not saved)", () => {
            rec = record.create({ type: context.scratch.recordType });
            return "ok";
        });
        if (!rec) return result;
        for (const [label, value] of [
            ["616.00", 616.0],
            ["616.01", 616.01],
            ["616.10", 616.1],
            ["'616.00' (a string)", "616.00"],
        ]) {
            t(`name set to ${label}: getValue`, () => {
                rec.setValue({ fieldId: "name", value });
                const stored = rec.getValue({ fieldId: "name" });
                return { getValue: stored, typeofGetValue: typeof stored };
            });
            // In standard mode getText after setValue threw SSS_INVALID_API_USAGE
            // at 2026.2 (#228), so it has its own case.
            t(`name set to ${label}: getText`, () =>
                rec.getText({ fieldId: "name" }),
            );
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
    "name set to '616.00' (a string): getText": "THROWS: SSS_INVALID_API_USAGE: Invalid API usage. You must use getValue to return the value set with setValue. ",
    "name set to '616.00' (a string): getValue": {
        "getValue": "616.00",
        "typeofGetValue": "string"
    },
    "name set to 616.00: getText": "THROWS: SSS_INVALID_API_USAGE: Invalid API usage. You must use getValue to return the value set with setValue. ",
    "name set to 616.00: getValue": {
        "getValue": 616,
        "typeofGetValue": "number"
    },
    "name set to 616.01: getText": "THROWS: SSS_INVALID_API_USAGE: Invalid API usage. You must use getValue to return the value set with setValue. ",
    "name set to 616.01: getValue": {
        "getValue": 616.01,
        "typeofGetValue": "number"
    },
    "name set to 616.10: getText": "THROWS: SSS_INVALID_API_USAGE: Invalid API usage. You must use getValue to return the value set with setValue. ",
    "name set to 616.10: getValue": {
        "getValue": 616.1,
        "typeofGetValue": "number"
    },
    "record.create (not saved)": "ok"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4958,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Oracle's [Set Decimal Number with Trailing Zeros](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526585508.html) says `setValue` with `616.00` stores a double (`616.0`) in 2.0 and an integer (`616`) in 2.1 (D-10 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)).

In 2.1, on the scratch record's text field `name` (created in memory, never saved), `getValue` returns what JavaScript passed: `616.00` comes back as the number `616`, `616.10` as `616.1`, `616.01` as `616.01`, and the string `'616.00'` as the string `'616.00'`. `616.00` and `616` are the same JavaScript number, so the trailing zeros never reach NetSuite; only a string keeps them. `getText` after `setValue` on a standard-mode record throws `SSS_INVALID_API_USAGE` ("You must use getValue to return the value set with setValue"), so the text NetSuite would store was not read, and the 2.0 side (a 2.0 entry point and a saved record) was not observed.

A later hand check saved the record and read it back in 2.0 and 2.1: on a text field 2.0 stores `"616.0"` and 2.1 `"616"`, so Oracle's claim holds after a save ([record-decimal-trailing-zeros-saved](record-decimal-trailing-zeros-saved.md)).

## Decision

`noTrailingZeroDecimalValue` is dropped (#239). The ticket builds a D-10 rule only if the result shows the difference is real, and it does not: in 2.1 a literal's trailing zeros are lost before the call, so `616.00` and `616` behave the same, and the 2.0 behaviour is Oracle's claim only. A source rule could see only the literal text, never a computed value (ADR 0005).
