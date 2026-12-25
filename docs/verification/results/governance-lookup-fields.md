# Governance cost of `search.lookupFields`, `record.load` and `record.submitFields`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/governance-lookup-fields.js](../../../verification/probes/governance-lookup-fields.js)
- **Contradictions settled:** C-037
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234), [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

The probe first ran read-only on a customer in #228. For the second probe batch of #192 (2026-12-16) it became a writing probe that also measures a scratch custom record; the Test and Results below are that run's. The customer figures are the same as in the first run.

## Test

```js
/**
 * How many governance units do `search.lookupFields`, `record.load` and
 * `record.submitFields` cost? The SAFE guide and Oracle's `search.lookupFields`
 * page say lookupFields costs 1 unit and the upgrade skill's breaking-changes
 * reference says 5; the SAFE guide says `record.load` and `submitFields` cost
 * 2 on a custom record and 5 on a non-transaction record, and the upgrade
 * skill says 10 for each (C-037).
 *
 * On a customer it only reads: it finds the first customer with a search and
 * measures lookupFields and load. On a custom record it writes, so it is a
 * writing probe (#234): it saves a scratch record named with the run's
 * prefix, measures submitFields, lookupFields and load on it, and deletes it
 * (the host's cleanup removes it if the delete fails). It measures the
 * remaining usage around each call and returns unit counts only, never an id
 * or a value.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @contradiction C-037
 * @rule preferLookupFields
 * @rule preferSubmitFields
 * @permission LIST_CUSTJOB VIEW
 */
define(["N/record", "N/runtime", "N/search"], (record, runtime, search) => ({
    run(_params, context) {
        const result = {};
        const script = runtime.getCurrentScript();
        const cost = (key, fn) => {
            const before = script.getRemainingUsage();
            try {
                fn();
                result[key] = before - script.getRemainingUsage();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };

        // A customer (non-transaction record): read only.
        let id;
        try {
            const rows = search
                .create({ columns: ["internalid"], type: "customer" })
                .run()
                .getRange({ end: 1, start: 0 });
            id = rows[0]?.id;
            if (!id) result.search = "no customer found";
        } catch (e) {
            result.search = `THROWS: ${e.name}: ${e.message}`;
        }
        if (id) {
            cost("search.lookupFields on a customer", () =>
                search.lookupFields({
                    columns: ["entityid"],
                    id,
                    type: "customer",
                }),
            );
            cost("record.load on a customer", () =>
                record.load({ id, type: "customer" }),
            );
        }

        // A custom record: the scratch record type.
        const type = context.scratch.recordType;
        let scratchId;
        cost("record.create and save of a scratch record", () => {
            const rec = record.create({ type });
            rec.setValue({
                fieldId: "name",
                value: `${context.scratch.prefix}gov`,
            });
            scratchId = rec.save();
        });
        if (!scratchId) return result;
        cost("record.submitFields on a scratch record", () =>
            record.submitFields({
                id: scratchId,
                type,
                values: { name: `${context.scratch.prefix}gov-submitted` },
            }),
        );
        cost("search.lookupFields on a scratch record", () =>
            search.lookupFields({ columns: ["name"], id: scratchId, type }),
        );
        cost("record.load on a scratch record", () =>
            record.load({ id: scratchId, type }),
        );
        cost("record.delete of the scratch record", () =>
            record.delete({ id: scratchId, type }),
        );
        return result;
    },
}));
```

## Results

```json
{
    "record.create and save of a scratch record": 6,
    "record.delete of the scratch record": 4,
    "record.load on a customer": 5,
    "record.load on a scratch record": 2,
    "record.submitFields on a scratch record": 2,
    "search.lookupFields on a customer": 1,
    "search.lookupFields on a scratch record": 1
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_CUSTJOB": "VIEW"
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
        "after": 4929,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

On a customer, `search.lookupFields` cost 1 unit and `record.load` 5. On the scratch custom record, `submitFields` cost 2, `lookupFields` 1 and `load` 2; creating and saving it cost 6 together and deleting it 4.

That matches the SAFE guide throughout: 1 for `lookupFields`, and for `load` and `submitFields` 2 on a custom record and 5 on a non-transaction record. Oracle's `search.lookupFields` page (1) agrees. The upgrade skill's breaking-changes reference (`lookupFields` 5, `load` 10, `submitFields` 10) is wrong for every call measured. `submitFields` was measured on a custom record only; its price on a customer (the SAFE guide's governance reference says 4) and on a transaction, and `load` on a transaction, were not measured here. [governance-customer-writes](governance-customer-writes.md) later measured `submitFields` on a customer: 5, and [governance-load-transaction](governance-load-transaction.md) `load` on three transaction types: 10.

## Decision

C-037 is verified: the SAFE guide's figures hold for `lookupFields`, for `load` on a custom and a non-transaction record, and for `submitFields` on a custom record. `preferLookupFields` and `preferSubmitFields` keep their level and their messages, which state no unit counts; both cite this page.
