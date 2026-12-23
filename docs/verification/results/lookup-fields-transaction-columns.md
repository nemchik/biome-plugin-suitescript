# `search.lookupFields` refuses `subtotal`, `taxamountoverride` and `createddate` on a transaction

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/lookup-fields-transaction-columns.js](../../../verification/probes/lookup-fields-transaction-columns.js)
- **Contradictions settled:** none
- **Issue:** [#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317) (spec [#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305))

## Test

```js
/**
 * Does `search.lookupFields` read the transaction fields `record.load` gives
 * under the same name? `noRecordLoadForLookup` offers it in place of a load, but
 * it takes search columns, not record fields. Oracle's records reference has
 * `subtotal` and `createddate` as body fields of transactions and `buildable` as
 * a body field of an assembly build only, none of them as a transaction search
 * column; it lists `datecreated` as a column of other records and an
 * opportunity, `shipzip` as a column of another record only, and does not have
 * `taxamountoverride` at all.
 *
 * One small `ROWNUM` query picks three records of each type, and each is loaded
 * once. Every column is looked up on its own, so a refused one hides nothing;
 * once a type refuses a column the other records of that type skip it. For each
 * answer: what the lookup gave, what the loaded record has, and whether they are
 * equal. `datecreated` is compared with the record's `createddate`, and `shipzip`
 * with the shipping address's `zip` when the record has no such field. An equal
 * empty value proves nothing and says so.
 *
 * Controls: `trandate`, which both should give, and a made-up column. The last
 * case per type asks for both in one call, to see whether one refused column
 * loses the rest.
 *
 * Read only. Transactions are real records, so it prints no value and no id,
 * only kinds and comparisons. A 28 s budget reports what is left as skipped.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission TRAN_FIND VIEW
 * @permission TRAN_SALESORD VIEW
 * @permission TRAN_CUSTINVC VIEW
 * @permission TRAN_PURCHORD VIEW
 * @permission TRAN_BUILD VIEW
 * @rule noRecordLoadForLookup
 */
define(["N/format", "N/query", "N/record", "N/search"], (
    format,
    query,
    record,
    search,
) => ({
    run() {
        const started = Date.now();
        const BUDGET_MS = 28000;
        const outOfTime = () => Date.now() - started > BUDGET_MS;
        const SKIPPED = `SKIPPED: over the ${BUDGET_MS / 1000} s budget`;
        const TYPES = {
            assemblybuild: "Build",
            invoice: "CustInvc",
            purchaseorder: "PurchOrd",
            salesorder: "SalesOrd",
        };
        const MADE_UP = "ssv_no_such_column";
        const COLUMNS = [
            "trandate",
            MADE_UP,
            "buildable",
            "subtotal",
            "taxamountoverride",
            "shipzip",
            "createddate",
            "datecreated",
        ];
        const DATES = {
            createddate: format.Type.DATETIME,
            datecreated: format.Type.DATETIME,
            trandate: format.Type.DATE,
        };
        // An error can quote a value or an id.
        const refusal = (e) =>
            `THROWS: ${e?.name}: ${String(e?.message).replace(/\d{3,}/g, "<N>")}`;
        const isEmpty = (value) =>
            value === undefined || value === null || value === "";

        /** What the loaded record has for a column: `{ from, value }`. */
        const onRecord = (rec, column) => {
            const fields = rec.getFields();
            const read = (fieldId) => ({
                from: `field ${fieldId}`,
                value: rec.getValue({ fieldId }),
            });
            if (fields.includes(column)) return read(column);
            if (column === "datecreated" && fields.includes("createddate")) {
                return read("createddate");
            }
            if (column === "shipzip") {
                const address = rec.getSubrecord({
                    fieldId: "shippingaddress",
                });
                return {
                    from: "shipping address zip",
                    value: address?.getValue({ fieldId: "zip" }),
                };
            }
            return { from: "no such field" };
        };
        const same = (column, looked, value) => {
            if (isEmpty(looked) && isEmpty(value)) return "both empty";
            if (isEmpty(looked)) return "only the record has a value";
            if (isEmpty(value)) return "only the lookup has a value";
            const type = DATES[column];
            if (type) {
                const parsed = format.parse({ type, value: looked });
                const minutes = Math.floor(value.getTime() / 60000);
                const apart = Math.floor(parsed.getTime() / 60000) - minutes;
                return Number.isNaN(apart)
                    ? "not comparable: not a date"
                    : apart === 0
                      ? "equal"
                      : `different: ${apart} minutes apart`;
            }
            if (typeof value === "number") {
                if (Number(looked) === value) return "equal";
                return Number(looked) === -value
                    ? "equal, sign reversed"
                    : "different";
            }
            return String(looked) === String(value) ? "equal" : "different";
        };
        const kind = (value) =>
            Array.isArray(value)
                ? `array of ${value.length}`
                : isEmpty(value)
                  ? "empty"
                  : typeof value;

        const lookUp = (type, id, rec, column) => {
            let answer;
            try {
                answer = search.lookupFields({ columns: [column], id, type });
            } catch (e) {
                return { refused: true, text: refusal(e) };
            }
            if (!answer || !Object.hasOwn(answer, column)) {
                return { text: "returned, without the column" };
            }
            const looked = answer[column];
            const text = { lookup: kind(looked) };
            try {
                const { from, value } = onRecord(rec, column);
                text.record = from;
                text.compared =
                    from === "no such field"
                        ? "nothing to compare"
                        : same(column, looked, value);
            } catch (e) {
                text.compared = refusal(e);
            }
            return { text };
        };

        const result = {};
        for (const [type, code] of Object.entries(TYPES)) {
            const out = {};
            result[type] = out;
            if (outOfTime()) {
                out.records = SKIPPED;
                continue;
            }
            let ids;
            try {
                ids = query
                    .runSuiteQL({
                        params: [code],
                        query: "SELECT t.id AS id FROM transaction t WHERE t.type = ? AND ROWNUM <= 3",
                    })
                    .asMappedResults()
                    .map((row) => row.id);
            } catch (e) {
                out.records = refusal(e);
                continue;
            }
            out.records = ids.length;
            const refused = new Set();
            ids.forEach((id, index) => {
                const label = `record ${index + 1}`;
                if (outOfTime()) {
                    out[label] = SKIPPED;
                    return;
                }
                let rec;
                try {
                    rec = record.load({ id, type });
                } catch (e) {
                    out[label] = `record.load ${refusal(e)}`;
                    return;
                }
                const columns = {};
                out[label] = columns;
                for (const column of COLUMNS) {
                    if (refused.has(column)) {
                        columns[column] =
                            "not asked again: refused on an earlier record";
                    } else if (outOfTime()) {
                        columns[column] = SKIPPED;
                    } else {
                        const { refused: wasRefused, text } = lookUp(
                            type,
                            id,
                            rec,
                            column,
                        );
                        columns[column] = text;
                        if (wasRefused) refused.add(column);
                    }
                }
                if (index > 0) return;
                const both = "trandate and the made-up column in one call";
                if (outOfTime()) {
                    columns[both] = SKIPPED;
                    return;
                }
                try {
                    const answer = search.lookupFields({
                        columns: ["trandate", MADE_UP],
                        id,
                        type,
                    });
                    columns[both] =
                        `returned: ${Object.keys(answer).sort().join(", ") || "nothing"}`;
                } catch (e) {
                    columns[both] = refusal(e);
                }
            });
        }
        return result;
    },
}));
```

## Results

```json
{
    "assemblybuild": {
        "record 1": {
            "buildable": {
                "compared": "nothing to compare",
                "lookup": "empty",
                "record": "no such field"
            },
            "createddate": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: createddate.",
            "datecreated": {
                "compared": "equal",
                "lookup": "string",
                "record": "field createddate"
            },
            "shipzip": {
                "compared": "THROWS: FIELD_1_IS_NOT_A_SUBRECORD_FIELD: Field shippingaddress is not a subrecord field.",
                "lookup": "empty"
            },
            "ssv_no_such_column": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: ssv_no_such_column.",
            "subtotal": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: subtotal.",
            "taxamountoverride": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: taxamountoverride.",
            "trandate": {
                "compared": "equal",
                "lookup": "string",
                "record": "field trandate"
            },
            "trandate and the made-up column in one call": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: ssv_no_such_column."
        },
        "record 2": {
            "buildable": {
                "compared": "nothing to compare",
                "lookup": "empty",
                "record": "no such field"
            },
            "createddate": "not asked again: refused on an earlier record",
            "datecreated": {
                "compared": "equal",
                "lookup": "string",
                "record": "field createddate"
            },
            "shipzip": {
                "compared": "THROWS: FIELD_1_IS_NOT_A_SUBRECORD_FIELD: Field shippingaddress is not a subrecord field.",
                "lookup": "empty"
            },
            "ssv_no_such_column": "not asked again: refused on an earlier record",
            "subtotal": "not asked again: refused on an earlier record",
            "taxamountoverride": "not asked again: refused on an earlier record",
            "trandate": {
                "compared": "equal",
                "lookup": "string",
                "record": "field trandate"
            }
        },
        "record 3": {
            "buildable": {
                "compared": "nothing to compare",
                "lookup": "empty",
                "record": "no such field"
            },
            "createddate": "not asked again: refused on an earlier record",
            "datecreated": {
                "compared": "equal",
                "lookup": "string",
                "record": "field createddate"
            },
            "shipzip": {
                "compared": "THROWS: FIELD_1_IS_NOT_A_SUBRECORD_FIELD: Field shippingaddress is not a subrecord field.",
                "lookup": "empty"
            },
            "ssv_no_such_column": "not asked again: refused on an earlier record",
            "subtotal": "not asked again: refused on an earlier record",
            "taxamountoverride": "not asked again: refused on an earlier record",
            "trandate": {
                "compared": "equal",
                "lookup": "string",
                "record": "field trandate"
            }
        },
        "records": 3
    },
    "invoice": {
        "record 1": {
            "buildable": {
                "compared": "nothing to compare",
                "lookup": "empty",
                "record": "no such field"
            },
            "createddate": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: createddate.",
            "datecreated": {
                "compared": "equal",
                "lookup": "string",
                "record": "field createddate"
            },
            "shipzip": {
                "compared": "equal",
                "lookup": "string",
                "record": "field shipzip"
            },
            "ssv_no_such_column": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: ssv_no_such_column.",
            "subtotal": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: subtotal.",
            "taxamountoverride": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: taxamountoverride.",
            "trandate": {
                "compared": "equal",
                "lookup": "string",
                "record": "field trandate"
            },
            "trandate and the made-up column in one call": "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: ssv_no_such_column."
        },
        "record 2": {
            "buildable": {
                "compared": "nothing to compare",
                "lookup": "empty",
                "record": "no such field"
            },
            "createddate": "not asked again: refused on an earlier record",
            "datecreated": {
                "compared": "equal",
                "lookup": "string",
                "record": "field createddate"
            },
            "shipzip": {
                "compared": "equal",
                "lookup": "string",
                "record": "field shipzip"
            },
            "ssv_no_such_column": "not asked again: refused on an earlier record",
            "subtotal": "not asked again: refused on an earlier record",
            "taxamountoverride": "not asked again: refused on an earlier record",
            "trandate": {
                "compared": "equal",
                "lookup": "string",
                "record": "field trandate"
            }
        },
        "record 3": {
            "buildable": {
                "compared": "nothing to compare",
                "lookup": "empty",
                "record": "no such field"
            },
            "createddate": "not asked again: refused on an earlier record",
            "datecreated": {
                "compared": "equal",
                "lookup": "string",
                "record": "field createddate"
            },
            "shipzip": {
                "compared": "equal",
                "lookup": "string",
                "record": "field shipzip"
            },
            "ssv_no_such_column": "not asked again: refused on an earlier record",
            "subtotal": "not asked again: refused on an earlier record",
            "taxamountoverride": "not asked again: refused on an earlier record",
            "trandate": {
                "compared": "equal",
                "lookup": "string",
                "record": "field trandate"
            }
        },
        "records": 3
    },
    "purchaseorder": {
        "record 1": {
            "buildable": "SKIPPED: over the 28 s budget",
            "createddate": "SKIPPED: over the 28 s budget",
            "datecreated": "SKIPPED: over the 28 s budget",
            "shipzip": "SKIPPED: over the 28 s budget",
            "ssv_no_such_column": "SKIPPED: over the 28 s budget",
            "subtotal": "SKIPPED: over the 28 s budget",
            "taxamountoverride": "SKIPPED: over the 28 s budget",
            "trandate": "SKIPPED: over the 28 s budget",
            "trandate and the made-up column in one call": "SKIPPED: over the 28 s budget"
        },
        "record 2": "SKIPPED: over the 28 s budget",
        "record 3": "SKIPPED: over the 28 s budget",
        "records": 3
    },
    "salesorder": {
        "records": "SKIPPED: over the 28 s budget"
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "TRAN_BUILD": "VIEW",
    "TRAN_CUSTINVC": "VIEW",
    "TRAN_FIND": "VIEW",
    "TRAN_PURCHORD": "VIEW",
    "TRAN_SALESORD": "VIEW"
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
        "after": 4866,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

The run covers three assembly builds and three invoices. The 28 s budget ran out during the first purchase order, so every purchase order and sales order case was skipped and nothing here was tested on either type.

- **Refused: `subtotal`, `taxamountoverride` and `createddate`.** On both types each threw `SSS_INVALID_SRCH_COL`, the error a made-up column gives. The records reference lists `subtotal` and `createddate` as body fields of an invoice, so code that loads one can read them, and a lookup under the same name cannot.
- **One refused column loses the whole call.** `trandate` alone works, but `trandate` with a made-up column threw and gave nothing back.
- **`datecreated` is the name for `createddate`.** It equalled the loaded record's `createddate`, to the minute, on all six records.
- **`shipzip` works.** On the three invoices it equalled the record's own `shipzip` field. On the assembly builds, which have no shipping address, it was accepted and empty.
- **`buildable` is accepted, but proves nothing.** The lookup was empty on all six records, and none of the loaded records had the field, the assembly builds included. Whether a lookup ever gives a value for it is unverified.
- **`trandate` (control)** was equal on all six.

Oracle's [records reference](../../../.agents/skills/netsuite-suitescript-records-reference/SKILL.md) is right about `subtotal`, `taxamountoverride` and `createddate`: its `transaction` search columns have none of them, and have `datecreated`. It does not list `shipzip` or `buildable` there either, and NetSuite accepts both, so a column missing from its list is not proof that a lookup refuses it.

There is no `lookup-fields-transaction-columns.expect.json`: which records the query picks, and how many fit in the time budget, can change between runs.

## Decision

[`noRecordLoadForLookup`](../../rules/noRecordLoadForLookup.md) (#317):

- It no longer reports a load that reads `subtotal` or `taxamountoverride`: a lookup cannot replace that load, whatever else it reads. The record type is not checked: the records reference lists `subtotal` as a body field of transactions only, and does not list `taxamountoverride` at all. Sales orders, purchase orders and the other transaction types are an extrapolation from the two types tested (unverified), which can only make the rule stay quiet.
- For a load that reads `createddate`, the message says that a transaction's column is `datecreated`. It says "on a transaction" because other records, such as a bill of materials, are listed with a `createddate` search column.
- `shipzip`, `buildable` and every other field are reported as before.
