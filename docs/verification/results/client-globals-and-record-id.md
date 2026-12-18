# `log` and `util` globals and `currentRecord.id` in a client script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** browser console (a hand check in the browser, not a runner probe), on a new record page, plus a deployed client script's `pageInit` on the same pages
- **Script type:** ClientScript
- **Contradictions settled:** C-001 (the client half)
- **Issue:** [#68](https://github.com/nemchik/biome-plugin-suitescript/issues/68), [#236](https://github.com/nemchik/biome-plugin-suitescript/issues/236)

## Test

Two record types, each opened as a new record and never saved first: a throwaway custom record type (`customrecord_bps_probe`, one name field) and a new Journal Entry (Transactions > Financial > Make Journal Entries). On each page this snippet was pasted into the browser developer tools console:

```js
// C1. Paste into the DevTools console on a NEW record page (not yet saved).
// #68 client half (log and util globals) and currentRecord.id on a new record.
// Prints one JSON line. Never prints an id: only its type and emptiness.
require(["N/currentRecord", "N/log", "N/util"], function (cr, l, u) {
    var out = {};
    function t(k, f) {
        try {
            out[k] = f();
        } catch (e) {
            out[k] = "THROWS: " + e.name + ": " + e.message;
        }
    }
    t("typeof log", function () {
        return typeof log;
    });
    t("typeof util", function () {
        return typeof util;
    });
    t("N/log is log", function () {
        return typeof log !== "undefined" && l === log;
    });
    t("N/util is util", function () {
        return typeof util !== "undefined" && u === util;
    });
    t("currentRecord.type", function () {
        return cr.get().type;
    });
    t("currentRecord.id", function () {
        var id = cr.get().id;
        return {
            typeof: typeof id,
            isNull: id === null,
            isUndefined: id === undefined,
            isEmptyString: id === "",
            hasValue: id !== null && id !== undefined && id !== "",
        };
    });
    console.log("C1 " + JSON.stringify(out));
});
```

A 2.1 client script deployed to both record types (through an SDF `clientscript` object, deployment status Testing) records the same from inside the script. Its `pageInit`, from the full script in [client-validate-async](client-validate-async.md):

```js
pageInit(context) {
  const rec = context.currentRecord;
  save({
    entryPoint: "pageInit",
    mode: context.mode,
    recordType: t(() => rec.type),
    currentRecordId: t(() => describeId(rec.id)),
    typeofLog: typeof log,
    typeofUtil: typeof util,
    engine: {
      graal: typeof Graal,
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    },
  });
  // ... (edit mode only: the record.load checks in client-record-load)
},
```

`describeId(id)` returns the same `{typeof, isNull, isUndefined, isEmptyString, hasValue}` object as the snippet. On an existing record in edit mode, the `C2` snippet in [client-record-load](client-record-load.md) prints the same description of `currentRecord.id`.

## Results

The console output was read in the browser and recorded as these values (the lines themselves were not kept):

| Check                | New `customrecord_bps_probe`                | New Journal Entry   |
| -------------------- | ------------------------------------------- | ------------------- |
| `typeof log`         | `"object"`                                  | `"object"`          |
| `typeof util`        | `"object"`                                  | `"object"`          |
| `N/log is log`       | `true`                                      | `true`              |
| `N/util is util`     | `true`                                      | `true`              |
| `currentRecord.type` | `"customrecord_bps_probe"`                  | not recorded        |
| `currentRecord.id`   | `typeof` `"string"`, `isEmptyString` `true` | `''` (empty string) |

On the new custom record, the deployed client script's `pageInit` (mode `create`) reported the same `typeof log`, `typeof util` and `currentRecord.id` as the snippet, and an engine with `Promise` and without `Object.prototype.toSource` (2.1).

On an existing `customrecord_bps_probe` record opened in edit mode, `currentRecord.id` was `typeof` `"number"` (from the `C2` snippet and from the deployed `pageInit`, mode `edit`).

## Explanation

In a client script, as in a RESTlet ([globals-log-util](globals-log-util.md)), `log` and `util` are globals and are the same objects `N/log` and `N/util` return, both from the console and inside a deployed 2.1 client script. The learning skill's "not globally available" is wrong on the client too, so C-001 now holds for RESTlets and client scripts; the other server script types are still unchecked. (Whether `log.debug` in a client script writes anything is a separate question, covered by `noClientLog`.)

`currentRecord.id` on a new, unsaved record is the empty string `''`, not `null` or `undefined`, and on a saved record it is a number. So `if (rec.id)` tells the two apart, while `rec.id === null` is never true on a new record.

## Decision

C-001 is verified for client scripts as well as RESTlets; ADR 0006 already follows the documentation, and no rule changes. No rule depends on `currentRecord.id` on a new record; the result is recorded for anyone writing one.
