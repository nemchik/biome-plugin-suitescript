# An `async` `validateField`, `validateLine`, `validateInsert` or `validateDelete` is not awaited

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed client script, driven through the browser UI on a new Journal Entry (a hand check, not a runner probe)
- **Script type:** ClientScript
- **Contradictions settled:** none
- **Issue:** [#236](https://github.com/nemchik/biome-plugin-suitescript/issues/236)
- **Type definitions repo:** [async-entry-points](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/async-entry-points.md) found that an `async saveRecord` resolving to `false` does not stop the save; it did not test the `validate*` entry points, which `N/types.d.ts` describes the same way

## Test

This 2.1 client script was deployed through SDF (`suitecloud project:deploy`) to the Journal Entry and to a throwaway custom record type, deployments in Testing status, which run for the script owner:

```xml
<clientscript scriptid="customscript_bps_probe_cs">
  <isinactive>F</isinactive>
  <name>bps probe cs</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/probe192/bps_probe_cs.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bps_probe_cs_je">
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <recordtype>JOURNALENTRY</recordtype>
      <status>TESTING</status>
    </scriptdeployment>
    <scriptdeployment scriptid="customdeploy_bps_probe_cs_rec">
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <recordtype>[customrecord_bps_probe]</recordtype>
      <status>TESTING</status>
    </scriptdeployment>
  </scriptdeployments>
</clientscript>
```

```js
/**
 * #236 (spec #192 user story 29) and #68's client half, in a deployed client
 * script:
 * - Does NetSuite await a validateField, validateLine, validateInsert or
 *   validateDelete that returns a promise (what an async function returns)?
 *   requireClientValidateReturn reports async validate* only if they behave
 *   like saveRecord (not awaited, promise taken as true).
 * - currentRecord.id on a new record ('' or null?) and on an existing one.
 * - record.load (sync and .promise) in a client script, which the upgrade
 *   skill says is unavailable.
 * - typeof log and typeof util in a client script.
 *
 * A validate* entry point acts only when the value typed is one of its own
 * scenario strings, "<target>:<scenario>":
 *   validateField  body Memo     field:sync-false | field:async-false | field:async-true
 *   validateLine   line Memo     line:sync-false  | line:async-false  | line:async-true
 *   validateInsert line Memo     insert:...
 *   validateDelete line Memo     delete:...
 * Anything else returns true at once. sync-false is the control that blocks;
 * async-true is the control that a resolved-true promise is accepted.
 *
 * Every observation goes to the console ("bps-probe ...") and to
 * sessionStorage key bpsProbe192 (console/c4-dump-client-log.js prints it).
 * No id is ever recorded: only its type and whether it is empty.
 * saveRecord blocks every save of a journal entry, so nothing is ever posted.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/record"], (record) => {
    const KEY = "bpsProbe192";
    const save = (entry) => {
        entry.at = new Date().toISOString().slice(11, 23);
        try {
            const list = JSON.parse(window.sessionStorage.getItem(KEY) || "[]");
            list.push(entry);
            window.sessionStorage.setItem(KEY, JSON.stringify(list));
        } catch (e) {
            console.log(
                "bps-probe storage failed: " + e.name + ": " + e.message,
            );
        }
        console.log("bps-probe " + JSON.stringify(entry));
    };
    const t = (f) => {
        try {
            return f();
        } catch (e) {
            return "THROWS: " + e.name + ": " + e.message;
        }
    };
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const describeId = (id) => ({
        typeof: typeof id,
        isNull: id === null,
        isUndefined: id === undefined,
        isEmptyString: id === "",
        hasValue: id !== null && id !== undefined && id !== "",
    });
    const scenarioOf = (value, target) => {
        if (typeof value !== "string") return null;
        const [prefix, scenario] = value.split(":");
        return prefix === target ? scenario : null;
    };
    // Returns what the entry point returns, and records the state before and 1.5 s after.
    const respond = (entryPoint, scenario, observe) => {
        const base = { entryPoint, scenario };
        save({ ...base, phase: "called", state: t(observe) });
        setTimeout(
            () => save({ ...base, phase: "1.5 s later", state: t(observe) }),
            1500,
        );
        if (scenario === "sync-false") return false;
        if (scenario === "async-false" || scenario === "async-true") {
            const result = scenario === "async-true";
            return (async () => {
                await wait(300);
                save({
                    ...base,
                    phase: "promise resolving",
                    resolvesTo: result,
                });
                return result;
            })();
        }
        save({ ...base, phase: "unknown scenario, returned true" });
        return true;
    };
    const lineState = (rec, sublistId) => () => ({
        lineCount: rec.getLineCount({ sublistId }),
    });
    const lineValidator = (entryPoint, target) => (context) => {
        const { currentRecord: rec, sublistId } = context;
        const value = t(() =>
            rec.getCurrentSublistValue({ sublistId, fieldId: "memo" }),
        );
        const scenario = scenarioOf(value, target);
        if (!scenario) return true;
        return respond(entryPoint, scenario, lineState(rec, sublistId));
    };

    return {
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
            if (context.mode !== "edit") return;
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
        },
        validateField(context) {
            const { currentRecord: rec, sublistId, fieldId } = context;
            if (sublistId) return true;
            const value = t(() => rec.getValue({ fieldId }));
            const scenario = scenarioOf(value, "field");
            if (!scenario) return true;
            return respond("validateField", scenario, () => ({
                value: rec.getValue({ fieldId }),
            }));
        },
        validateLine: lineValidator("validateLine", "line"),
        validateInsert: lineValidator("validateInsert", "insert"),
        validateDelete: lineValidator("validateDelete", "delete"),
        saveRecord(context) {
            const type = t(() => context.currentRecord.type);
            if (type === "journalentry") {
                save({
                    entryPoint: "saveRecord",
                    recordType: type,
                    blocked: true,
                });
                return false;
            }
            return true;
        },
    };
});
```

On a new Journal Entry (never saved: `saveRecord` blocks every journal save), each scenario was typed into a Memo field and the page's reaction noted:

1. **validateField** (body Memo): type `field:sync-false`, press Tab; then the same with `field:async-false` and `field:async-true`.
2. **validateLine**: on the Lines subtab, any account, Debit `1`, line Memo = `line:sync-false`, `line:async-false` or `line:async-true`, click Add.
3. **validateInsert**: with a line selected whose Memo is `insert:sync-false`, `insert:async-false` or `insert:async-true`, click Insert.
4. **validateDelete**: add lines with Memo `delete:sync-false`, `delete:async-false` and `delete:async-true`; select each and click Remove.

`sync-false` returns `false` (the control that blocks), `async-false` returns a promise that resolves to `false` after 0.3 s (the question), and `async-true` returns a promise that resolves to `true` (the control that a promise is accepted).

## Results

The browser console's `bps-probe` lines confirmed that each entry point was called for each scenario and that each promise resolved about 0.3 s later. What the page did:

| Entry point      | `sync-false`                           | `async-false`                                | `async-true` |
| ---------------- | -------------------------------------- | -------------------------------------------- | ------------ |
| `validateField`  | blocked: the cursor stays in the field | not blocked: the cursor moves on, value kept | not blocked  |
| `validateLine`   | blocked: the line is not added         | not blocked: the line is added               | not blocked  |
| `validateInsert` | blocked: no line inserted              | not blocked: a blank line is inserted        | not blocked  |
| `validateDelete` | blocked: the line is kept              | not blocked: the line is removed             | not blocked  |

`validateInsert` runs when Insert is clicked and reads the line selected at that moment, not the new line: a Memo typed into the inserted line and then added does not reach `validateInsert`.

## Explanation

All four `validate*` entry points behave like `saveRecord`: NetSuite does not wait for a returned promise and treats it as `true`, so a promise resolving to `false` cannot block the change. The `sync-false` controls show each entry point can block when it returns `false` itself, and the `async-true` controls show the promise is not rejected outright. This matches what `N/types.d.ts` says about them ("Must be synchronous. NetSuite does not wait for a returned promise and treats it as true"), which until now was verified for `saveRecord` only.

## Decision

`requireClientValidateReturn` reports an `async` `validateField`, `validateLine`, `validateInsert` or `validateDelete` as `error`, as it already did for `async saveRecord` (spec #192, user story 29). Its source comment cites this page.
