# `record.save`, `submitFields` and `delete` in a client script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: a 2.1 client script deployed with SuiteCloud `project:deploy` on a throwaway custom record type, whose `pageInit` ran on the record's create page in the logged-in browser (only when the page URL carried a flag); the result was read from `window`; the script deleted every record it made
- **Script type:** ClientScript
- **Contradictions settled:** none
- **Issue:** [#236](https://github.com/nemchik/biome-plugin-suitescript/issues/236) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192))

The upgrade skill's breaking-changes table says `N/record` load and save are "Server-side scripts only (not client scripts)" (C-025). [client-record-load](client-record-load.md) showed `record.load` works in a client script and left save untested.

## Test

```js
/**
 * Check 6 (#236): N/record save in a client script. Runs only when the page
 * URL has bps3run=1; the result goes to window.bps3Result.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/record"], (record) => {
    const TYPE = "customrecord_bps3_probe";
    const pageInit = () => {
        if (!/bps3run=1/.test(window.location.search)) return;
        const r = { engineNote: typeof Promise };
        const t = (k, f) => {
            try {
                r[k] = f();
            } catch (e) {
                r[k] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        let id;
        let id2;
        t("record.create + rec.save()", () => {
            const rec = record.create({ type: TYPE });
            rec.setValue({ fieldId: "name", value: "bps3 cs save probe" });
            id = rec.save();
            return { returned: typeof id, truthy: !!id };
        });
        if (id) {
            t("record.load + rec.save()", () => {
                const rec = record.load({ type: TYPE, id });
                rec.setValue({
                    fieldId: "name",
                    value: "bps3 cs save probe 2",
                });
                const back = rec.save();
                return {
                    returned: typeof back,
                    sameId: String(back) === String(id),
                };
            });
            t("record.submitFields", () => {
                const back = record.submitFields({
                    type: TYPE,
                    id,
                    values: { name: "bps3 cs save probe 3" },
                });
                return {
                    returned: typeof back,
                    sameId: String(back) === String(id),
                };
            });
            t("record.load name after saves", () =>
                record.load({ type: TYPE, id }).getValue({ fieldId: "name" }),
            );
        }
        window.bps3Ids = [id];
        window.bps3Result = r;
        const p = (async () => {
            try {
                const rec = await record.create.promise({ type: TYPE });
                rec.setValue({
                    fieldId: "name",
                    value: "bps3 cs save promise probe",
                });
                id2 = await rec.save.promise();
                r["rec.save.promise()"] = {
                    returned: typeof id2,
                    truthy: !!id2,
                };
            } catch (e) {
                r["rec.save.promise()"] = `THROWS: ${e.name}: ${e.message}`;
            }
            window.bps3Ids.push(id2);
            for (const x of window.bps3Ids) {
                if (!x) continue;
                try {
                    record.delete({ type: TYPE, id: x });
                    r["delete " + window.bps3Ids.indexOf(x)] = "ok";
                } catch (e) {
                    r["delete " + window.bps3Ids.indexOf(x)] =
                        `THROWS: ${e.name}: ${e.message}`;
                }
            }
            window.bps3Done = true;
        })();
        window.bps3Promise = p;
    };
    return { pageInit };
});
```

## Results

`window.bps3Result` after `window.bps3Done`:

```json
{
    "engineNote": "function",
    "record.create + rec.save()": { "returned": "number", "truthy": true },
    "record.load + rec.save()": { "returned": "number", "sameId": true },
    "record.submitFields": { "returned": "number", "sameId": true },
    "record.load name after saves": "bps3 cs save probe 3",
    "rec.save.promise()": { "returned": "number", "truthy": true },
    "delete 0": "ok",
    "delete 1": "ok"
}
```

A SuiteQL count afterwards found no record of the type left.

## Explanation

A client script can write records with `N/record`: `record.create(...).save()`, `record.load(...).save()`, `record.submitFields` and `rec.save.promise()` each return the record's id as a number, the saves and the field submit are visible to a later `record.load`, and `record.delete` works. Together with [client-record-load](client-record-load.md), the upgrade skill's "Server-side scripts only (not client scripts)" for `N/record` load and save is wrong on both counts; Oracle's `N/record` page, which lists these methods for client scripts, is right.

Each call is synchronous in the browser except the `.promise` one; this check does not measure how long the synchronous calls block the page.

## Decision

No rule depends on it, and no rule reports `N/record` in a client script, so nothing changes. C-025's row now cites this page for save as well as load.
