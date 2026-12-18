# `record.load` in a client script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** browser console (a hand check in the browser, not a runner probe), on an existing record in edit mode, plus a deployed client script's `pageInit` on the same page
- **Script type:** ClientScript
- **Contradictions settled:** C-025
- **Issue:** [#236](https://github.com/nemchik/biome-plugin-suitescript/issues/236)

## Test

A record of a throwaway custom record type (`customrecord_bps_probe`) was saved, then opened in edit mode. The 2.1 client script deployed to the record type (an SDF `clientscript` object, deployment status Testing; full source in [client-validate-async](client-validate-async.md)) runs this in `pageInit` when `context.mode` is `edit`:

```js
save({
    entryPoint: "pageInit",
    check: "record.load (sync)",
    result: t(() => {
        const loaded = record.load({ type: rec.type, id: rec.id });
        return {
            typeofResult: typeof loaded,
            sameType: loaded.type === rec.type,
            sameId: String(loaded.id) === String(rec.id),
            isDynamic: loaded.isDynamic,
        };
    }),
});
save({
    entryPoint: "pageInit",
    check: "typeof record.load.promise",
    result: t(() => typeof record.load.promise),
});
t(() =>
    record.load.promise({ type: rec.type, id: rec.id }).then(
        (loaded) =>
            save({
                entryPoint: "pageInit",
                check: "record.load.promise",
                result: {
                    resolved: true,
                    sameType: loaded.type === rec.type,
                    sameId: String(loaded.id) === String(rec.id),
                },
            }),
        (e) =>
            save({
                entryPoint: "pageInit",
                check: "record.load.promise",
                result: "REJECTS: " + e.name + ": " + e.message,
            }),
    ),
);
```

Then this snippet was pasted into the browser developer tools console on the same page:

```js
// C2. Paste into the DevTools console on an EXISTING bps probe record, in EDIT mode.
// record.load in client code (the upgrade skill says it is unavailable there),
// sync and .promise, loading the record on screen by its own type and id.
// Prints JSON lines. Never prints an id: only whether it matched.
require(["N/currentRecord", "N/record"], function (cr, record) {
    var out = {};
    function t(k, f) {
        try {
            out[k] = f();
        } catch (e) {
            out[k] = "THROWS: " + e.name + ": " + e.message;
        }
    }
    var current = cr.get();
    t("currentRecord.type", function () {
        return current.type;
    });
    t("currentRecord.id", function () {
        var id = current.id;
        return {
            typeof: typeof id,
            isNull: id === null,
            isEmptyString: id === "",
            hasValue: id !== null && id !== undefined && id !== "",
        };
    });
    t("record.load (sync)", function () {
        var loaded = record.load({ type: current.type, id: current.id });
        return {
            typeofResult: typeof loaded,
            sameType: loaded.type === current.type,
            sameId: String(loaded.id) === String(current.id),
            isDynamic: loaded.isDynamic,
        };
    });
    t("typeof record.load.promise", function () {
        return typeof record.load.promise;
    });
    console.log("C2 " + JSON.stringify(out));
    try {
        record.load.promise({ type: current.type, id: current.id }).then(
            function (loaded) {
                console.log(
                    "C2 promise " +
                        JSON.stringify({
                            resolved: true,
                            sameType: loaded.type === current.type,
                            sameId: String(loaded.id) === String(current.id),
                        }),
                );
            },
            function (e) {
                console.log(
                    "C2 promise " +
                        JSON.stringify({ rejected: e.name + ": " + e.message }),
                );
            },
        );
    } catch (e) {
        console.log(
            "C2 promise " +
                JSON.stringify({ throws: e.name + ": " + e.message }),
        );
    }
});
```

## Results

The console output was read in the browser and recorded as these values (the lines themselves were not kept). The console snippet and the deployed `pageInit` gave the same results:

| Check                        | Result                                                            |
| ---------------------------- | ----------------------------------------------------------------- |
| `currentRecord.id`           | `typeof` `"number"`                                               |
| `record.load (sync)`         | a record: `sameType` `true`, `sameId` `true`, `isDynamic` `false` |
| `typeof record.load.promise` | `"function"`                                                      |
| `record.load.promise`        | resolved: `sameType` `true`, `sameId` `true`                      |

Nothing threw or rejected.

## Explanation

A client script can call `record.load`, both synchronously and as `record.load.promise`, and gets the record it asked for. Oracle's `N/record` page is right (it lists `record.load` for client and server scripts and `record.load.promise` for client scripts); the upgrade skill's breaking-changes table, which says `N/record` load and save are "Server-side scripts only (not client scripts)", is wrong about load. Only load was tested here; `record.save`, `submitFields`, `save.promise` and `delete` were tested later and work too ([client-record-save](client-record-save.md)).

## Decision

C-025 is verified: `record.load` works in a client script. No rule depends on it, and no rule reports `N/record` in a client script, so nothing changes.
