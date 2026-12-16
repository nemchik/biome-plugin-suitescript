# Sublist line numbers, and a read past the last line

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/record-sublist-line-index.js](../../../verification/probes/record-sublist-line-index.js)
- **Contradictions settled:** C-036
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * Are 2.1 sublist lines numbered from 0, and what does a read past either end
 * do? SuiteScript 1.0 counted lines from 1, so a converted loop from 1 to
 * `<= getLineCount()` reads one past the last line; `findSublistLineWithValue`
 * returns -1 when nothing matches, so `> 0` misses line 0. The rules
 * `noOneBasedSublistLoop` and `noFindLineGreaterThanZero` (#217) rest on
 * documentation only, and C-036 asks whether the read past the last line
 * throws.
 *
 * A journal entry is built in memory in standard and in dynamic mode with one
 * `line` whose `memo` is set, and never saved, so nothing is written.
 * `record.create` needs the record's `CREATE` permission even with nothing
 * saved (package guide, Permissions), which makes this a writing probe. The
 * dynamic line needs an account to commit, so the probe reads active account
 * ids with SuiteQL under Accounts (`LIST_ACCOUNT`) VIEW, and returns none.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission TRAN_JOURNAL CREATE
 * @permission LIST_ACCOUNT VIEW
 * @contradiction C-036
 * @rule noOneBasedSublistLoop
 * @rule noFindLineGreaterThanZero
 */
define(["N/query", "N/record"], (query, record) => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                const value = fn();
                result[key] = value === undefined ? "undefined" : value;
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
        const line = { sublistId: "line" };
        const memo = { fieldId: "memo", sublistId: "line" };
        const value = "ssv line zero";
        const reads = (label, rec) => {
            t(`${label}: getLineCount`, () => rec.getLineCount(line));
            for (const index of [0, 1, -1]) {
                t(`${label}: getSublistValue line ${index}`, () =>
                    rec.getSublistValue({ ...memo, line: index }),
                );
            }
            t(`${label}: findSublistLineWithValue (first line's value)`, () =>
                rec.findSublistLineWithValue({ ...memo, value }),
            );
            t(`${label}: findSublistLineWithValue (missing value)`, () =>
                rec.findSublistLineWithValue({
                    ...memo,
                    value: "ssv no such memo",
                }),
            );
        };

        let standard;
        t("standard: build", () => {
            standard = record.create({
                isDynamic: false,
                type: "journalentry",
            });
            standard.setSublistValue({ ...memo, line: 0, value });
            return "ok";
        });
        if (standard) reads("standard", standard);

        // commitLine needs an account on a journal line (USER_ERROR without one at
        // 2026.2, #228), so the line takes the first active account that commits.
        // Account ids are looked up here and never returned.
        let accounts = [];
        t("dynamic: active accounts found", () => {
            accounts = query
                .runSuiteQL({
                    query: "SELECT a.id FROM account a WHERE a.isinactive = 'F' FETCH FIRST 20 ROWS ONLY",
                })
                .asMappedResults()
                .map((row) => row.id);
            return accounts.length;
        });
        let dynamic;
        t("dynamic: build", () => {
            dynamic = record.create({ isDynamic: true, type: "journalentry" });
            dynamic.selectNewLine(line);
            dynamic.setCurrentSublistValue({ ...memo, value });
            return "ok";
        });
        if (dynamic) {
            t("dynamic: commitLine", () => {
                let last = "no account to try";
                for (const [tried, account] of accounts.entries()) {
                    try {
                        dynamic.setCurrentSublistValue({
                            fieldId: "account",
                            sublistId: "line",
                            value: account,
                        });
                        dynamic.commitLine(line);
                        return tried === 0
                            ? "ok"
                            : `ok after ${tried} other accounts`;
                    } catch (e) {
                        last = `${e.name}: ${e.message}`;
                    }
                }
                return `THROWS (every account): ${last}`;
            });
            reads("dynamic", dynamic);
        }
        return result;
    },
}));
```

## Results

```json
{
    "dynamic: active accounts found": 20,
    "dynamic: build": "ok",
    "dynamic: commitLine": "ok",
    "dynamic: findSublistLineWithValue (first line's value)": 0,
    "dynamic: findSublistLineWithValue (missing value)": -1,
    "dynamic: getLineCount": 1,
    "dynamic: getSublistValue line -1": "THROWS: SSS_INVALID_SUBLIST_OPERATION: You have attempted an invalid sublist or line item operation. You are either trying to access a field on a non-existent line or you are trying to add or remove lines from a static sublist.",
    "dynamic: getSublistValue line 0": "ssv line zero",
    "dynamic: getSublistValue line 1": "THROWS: SSS_INVALID_SUBLIST_OPERATION: You have attempted an invalid sublist or line item operation. You are either trying to access a field on a non-existent line or you are trying to add or remove lines from a static sublist.",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "standard: build": "ok",
    "standard: findSublistLineWithValue (first line's value)": 0,
    "standard: findSublistLineWithValue (missing value)": -1,
    "standard: getLineCount": 1,
    "standard: getSublistValue line -1": "undefined",
    "standard: getSublistValue line 0": "ssv line zero",
    "standard: getSublistValue line 1": "undefined"
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_ACCOUNT": "VIEW",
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
        "after": 4930,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

This is the rerun after the probe fix (#228): the first run's dynamic line had no account, so `commitLine` failed and the dynamic half read an empty sublist. The rerun looks up an active account first, and its output is the one above.

- Lines count from 0 in both modes: with one line, `getLineCount` is 1 and `getSublistValue` at line 0 returns the memo.
- `findSublistLineWithValue` returns 0 for the first line's value and -1 for a missing one, in both modes.
- A read past either end differs by mode. In standard mode `getSublistValue` at line 1 (past the last) and at -1 returns `undefined`, with no error. In dynamic mode both throw `SSS_INVALID_SUBLIST_OPERATION`.

So the type definitions are right (C-036): `undefined` in standard mode, `SSS_INVALID_SUBLIST_OPERATION` in dynamic mode. The upgrade skill's sample, a standard-mode record whose 1-based loop "errors on last", is wrong for standard mode: the last iteration silently reads `undefined`.

## Decision

C-036 is verified. `noOneBasedSublistLoop` keeps `error`: the loop skips line 0 in both modes, and its message makes no claim about a throw. `noFindLineGreaterThanZero` keeps `error`: the 0 and -1 returns are now verified. Both cite this page.
