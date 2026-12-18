# Standard-mode and dynamic-mode sublist calls on the wrong record

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/record-mode-mismatch.js](../../../verification/probes/record-mode-mismatch.js)
- **Contradictions settled:** none
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * Do dynamic-mode sublist calls fail on a standard-mode record, and standard
 * ones on a dynamic-mode record? `noMixedRecordMode` is built only if a probe
 * shows the mismatch fails (spec #192, user story 73). A journal entry has a
 * `line` sublist with a free-text `memo` column, so each call needs no other
 * record. Each record is created in memory and never saved, so nothing is
 * written; `record.create` needs the record's `CREATE` permission even with
 * nothing saved (package guide, Permissions), which makes this a writing
 * probe. A mode-matched call is the control for each mismatched one.
 * A setter returns the record for chaining, and a serialised record carries
 * internal ids the output scrubber does not catch, so only plain values are
 * returned: a record becomes "returned the record", any other object its
 * type (#228).
 *
 * No rule or contradiction yet: #234 builds `noMixedRecordMode` from it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission TRAN_JOURNAL CREATE
 * @tooling
 */
define(["N/record"], (record) => ({
    run() {
        const result = {};
        const records = [];
        // Never return a Record or another platform object: only plain values.
        const plain = (value) => {
            if (value === undefined) return "ok";
            if (records.includes(value)) return "returned the record";
            if (value !== null && typeof value === "object") {
                return `returned ${Object.prototype.toString.call(value)}`;
            }
            return value;
        };
        const t = (key, fn) => {
            try {
                result[key] = plain(fn());
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        result.engine = {
            graal: typeof Graal,
            guess:
                typeof Object.prototype.toSource === "function"
                    ? "2.0"
                    : typeof Promise === "function"
                      ? "2.1"
                      : "unknown",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        };
        const line = { sublistId: "line" };
        const memo = { fieldId: "memo", sublistId: "line" };

        let standard;
        t("standard: record.create", () => {
            standard = record.create({
                isDynamic: false,
                type: "journalentry",
            });
            records.push(standard);
            return `isDynamic ${standard.isDynamic}`;
        });
        if (standard) {
            t("standard: setSublistValue (matched)", () =>
                standard.setSublistValue({ ...memo, line: 0, value: "a" }),
            );
            t("standard: insertLine (matched)", () =>
                standard.insertLine({ ...line, line: 1 }),
            );
            t("standard: getSublistValue (matched)", () =>
                standard.getSublistValue({ ...memo, line: 0 }),
            );
            t("standard: selectNewLine", () => standard.selectNewLine(line));
            t("standard: selectLine", () =>
                standard.selectLine({ ...line, line: 0 }),
            );
            t("standard: setCurrentSublistValue", () =>
                standard.setCurrentSublistValue({ ...memo, value: "b" }),
            );
            t("standard: getCurrentSublistValue", () =>
                standard.getCurrentSublistValue(memo),
            );
            t("standard: commitLine", () => standard.commitLine(line));
            t("standard: cancelLine", () => standard.cancelLine(line));
            t("standard: line count after", () => standard.getLineCount(line));
        }

        let dynamic;
        t("dynamic: record.create", () => {
            dynamic = record.create({ isDynamic: true, type: "journalentry" });
            records.push(dynamic);
            return `isDynamic ${dynamic.isDynamic}`;
        });
        if (dynamic) {
            t("dynamic: selectNewLine (matched)", () =>
                dynamic.selectNewLine(line),
            );
            t("dynamic: setCurrentSublistValue (matched)", () =>
                dynamic.setCurrentSublistValue({ ...memo, value: "a" }),
            );
            t("dynamic: getCurrentSublistValue (matched)", () =>
                dynamic.getCurrentSublistValue(memo),
            );
            t("dynamic: setSublistValue", () =>
                dynamic.setSublistValue({ ...memo, line: 0, value: "b" }),
            );
            t("dynamic: insertLine", () =>
                dynamic.insertLine({ ...line, line: 0 }),
            );
            t("dynamic: getSublistValue", () =>
                dynamic.getSublistValue({ ...memo, line: 0 }),
            );
            t("dynamic: line count after", () => dynamic.getLineCount(line));
        }
        return result;
    },
}));
```

## Results

```json
{
    "dynamic: getCurrentSublistValue (matched)": "a",
    "dynamic: getSublistValue": "",
    "dynamic: insertLine": "returned the record",
    "dynamic: line count after": 1,
    "dynamic: record.create": "isDynamic true",
    "dynamic: selectNewLine (matched)": "returned the record",
    "dynamic: setCurrentSublistValue (matched)": "returned the record",
    "dynamic: setSublistValue": "THROWS: TypeError: dynamic.setSublistValue is not a function",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "standard: cancelLine": "THROWS: TypeError: standard.cancelLine is not a function",
    "standard: commitLine": "THROWS: TypeError: standard.commitLine is not a function",
    "standard: getCurrentSublistValue": "THROWS: TypeError: standard.getCurrentSublistValue is not a function",
    "standard: getSublistValue (matched)": "a",
    "standard: insertLine (matched)": "returned the record",
    "standard: line count after": 2,
    "standard: record.create": "isDynamic false",
    "standard: selectLine": "THROWS: TypeError: standard.selectLine is not a function",
    "standard: selectNewLine": "THROWS: TypeError: standard.selectNewLine is not a function",
    "standard: setCurrentSublistValue": "THROWS: TypeError: standard.setCurrentSublistValue is not a function",
    "standard: setSublistValue (matched)": "returned the record"
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "TRAN_JOURNAL": "CREATE"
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
        "after": 4940,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

The mismatch fails, with a `TypeError`. A standard-mode record (`isDynamic` false, the default) has no `selectLine`, `selectNewLine`, `setCurrentSublistValue`, `getCurrentSublistValue`, `commitLine` or `cancelLine`: each call throws `TypeError: ... is not a function`. A dynamic-mode record has no `setSublistValue`. The mode-matched controls work. `getSublistValue` exists in both modes (on the dynamic record's uncommitted line it returned `""`), and `insertLine` works in both.

Oracle's upgrade skill (`references/breaking-changes.md`, "8. Dynamic vs Standard Record Mode") calls the mix a "Common Mistake" and says `setSublistValue` on a dynamic record "Throws: SSS_INVALID_API_USAGE". The failure is right; the error is not: the method is missing, so it is a `TypeError`.

The setters return the record, for chaining. The first run returned it whole, and the serialised record carried internal ids, so the probe was changed to report "returned the record" (#228); the output above is that rerun's.

## Decision

`noMixedRecordMode` is built (spec #192, user story 73): `error`, in `recommended`. It reports exactly the methods shown missing above, on the record an N/record `create`, `load`, `copy` or `transform` returns when `isDynamic` is missing or a literal, chained or through a variable that is never reassigned. Its source comment cites this page.
