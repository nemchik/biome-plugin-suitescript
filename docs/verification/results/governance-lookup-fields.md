# Governance cost of `search.lookupFields` and `record.load` on a customer

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/governance-lookup-fields.js](../../../verification/probes/governance-lookup-fields.js)
- **Contradictions settled:** C-037
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * How many governance units do `search.lookupFields` and `record.load` cost on
 * a customer? The SAFE guide and Oracle's `search.lookupFields` page say
 * lookupFields costs 1 unit and the upgrade skill's breaking-changes reference
 * says 5; the SAFE guide says `record.load` costs 5 on a non-transaction record
 * and the upgrade skill says 10. Read-only: it finds the first customer with a
 * search, then measures the remaining usage around each call. It returns unit
 * counts only, never the customer's id or values.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-037
 * @rule preferLookupFields
 * @permission LIST_CUSTJOB VIEW
 */
define(["N/record", "N/runtime", "N/search"], (record, runtime, search) => ({
    run() {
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
        let id;
        try {
            const rows = search
                .create({ columns: ["internalid"], type: "customer" })
                .run()
                .getRange({ end: 1, start: 0 });
            id = rows[0]?.id;
        } catch (e) {
            return { search: `THROWS: ${e.name}: ${e.message}` };
        }
        if (!id) return { search: "no customer found" };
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
        return result;
    },
}));
```

## Results

```json
{
    "record.load on a customer": 5,
    "search.lookupFields on a customer": 1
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
        "after": 4984,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

On a customer, `search.lookupFields` cost 1 unit and `record.load` 5. That matches the SAFE guide (1 for `lookupFields`; 5 for loading a non-transaction record) and Oracle's `search.lookupFields` page (1). The upgrade skill's breaking-changes reference (`lookupFields` 5, `load` 10) is wrong for both. `record.submitFields` was not measured: it writes, and this probe is read-only. The transaction and custom-record prices of `load` were not measured either.

## Decision

C-037 is verified for `lookupFields` and for `load` on a non-transaction record: the SAFE guide's figures hold. `preferLookupFields` and `preferSubmitFields` keep their level and their messages, which state no unit counts; `preferLookupFields` cites this page. The `submitFields` price stays unmeasured, and no rule depends on it.
