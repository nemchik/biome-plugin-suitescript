# `search.lookupFields` refuses the same 18 body fields on eleven transaction types

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/lookup-fields-transaction-types.js](../../../verification/probes/lookup-fields-transaction-types.js)
- **Contradictions settled:** [C-057](../contradictions.md#c-057), for the account tested
- **Issue:** [#323](https://github.com/nemchik/biome-plugin-suitescript/issues/323)

## Test

```js
/**
 * Which columns does `search.lookupFields` accept on a sales order, a purchase
 * order and other common transactions, and does each give what the loaded record
 * has (#323)? `noRecordLoadForLookup` offers it in place of a load.
 * lookup-fields-transaction-columns settled eight columns on invoices and
 * assembly builds and ran out of time before the other two types, so this takes
 * one type per run. `--param type=invoice` repeats a type whose answers are known.
 *
 * COLUMNS holds body fields Oracle's records reference lists on these types,
 * whether or not it lists them as search columns, then a few search columns that
 * may hold a refused field's value (RENAMED).
 *
 * They are asked in sets. A refusal loses the whole call and names one column, so
 * that column is dropped and the rest asked again until the set is accepted. If a
 * refusal names no column of the set, its text is printed and the set is asked
 * one column at a time. Up to three records are then loaded and compared. With
 * the time left, each refused column is asked once more on its own.
 *
 * It starts no new lookup of a set after 13 s, to leave time to compare, and no new
 * step at all after 22 s. A set that did not finish is not reported:
 * `next from` gives the number to run again with, `--param from=<number>` (0 the
 * first time), so a slow run costs no deploy.
 *
 * Controls: `trandate`, which should be accepted and equal, and a made-up column,
 * which should be refused. Two empty values are "both empty", which proves
 * nothing about the value.
 *
 * Read only. Transactions are real records, so it prints no value and no id, only
 * column names, kinds and comparisons.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @param type ^(salesorder|purchaseorder|invoice|estimate|cashsale|creditmemo|returnauthorization|itemfulfillment|itemreceipt|vendorbill|customerpayment|journalentry)$
 * @param from ^[0-9]{1,2}$
 * @permission TRAN_FIND VIEW
 * @permission TRAN_SALESORD VIEW
 * @permission TRAN_PURCHORD VIEW
 * @permission TRAN_CUSTINVC VIEW
 * @permission TRAN_ESTIMATE VIEW
 * @permission TRAN_CASHSALE VIEW
 * @permission TRAN_CUSTCRED VIEW
 * @permission TRAN_RTNAUTH VIEW
 * @permission TRAN_ITEMSHIP VIEW
 * @permission TRAN_ITEMRCPT VIEW
 * @permission TRAN_VENDBILL VIEW
 * @permission TRAN_CUSTPYMT VIEW
 * @permission TRAN_JOURNAL VIEW
 * @timeout 45
 * @rule noRecordLoadForLookup
 */
define(["N/format", "N/query", "N/record", "N/search"], (
    format,
    query,
    record,
    search,
) => ({
    run({ type, from }) {
        const started = Date.now();
        const SETS_MS = 13000;
        const BUDGET_MS = 22000;
        const outOfTime = (limit = BUDGET_MS) => Date.now() - started > limit;
        const SKIPPED = `SKIPPED: over the ${BUDGET_MS / 1000} s budget`;
        /** The type's code in SuiteQL's `transaction.type`. */
        const CODES = {
            cashsale: "CashSale",
            creditmemo: "CustCred",
            customerpayment: "CustPymt",
            estimate: "Estimate",
            invoice: "CustInvc",
            itemfulfillment: "ItemShip",
            itemreceipt: "ItemRcpt",
            journalentry: "Journal",
            purchaseorder: "PurchOrd",
            returnauthorization: "RtnAuth",
            salesorder: "SalesOrd",
            vendorbill: "VendBill",
        };
        const SET_SIZE = 12;
        const COLUMNS = [
            // Body fields most scripts read, with both controls.
            [
                "trandate",
                "ssv_no_such_column",
                "tranid",
                "entity",
                "memo",
                "total",
            ],
            [
                "status",
                "subtotal",
                "createddate",
                "taxamountoverride",
                "taxtotal",
            ],
            ["discounttotal", "shippingcost", "handlingcost", "orderstatus"],
            [
                "approvalstatus",
                "currency",
                "exchangerate",
                "subsidiary",
                "department",
            ],
            [
                "class",
                "location",
                "createdfrom",
                "terms",
                "shipmethod",
                "shipdate",
            ],
            [
                "duedate",
                "salesrep",
                "otherrefnum",
                "postingperiod",
                "billaddress",
            ],
            ["shipaddress", "lastmodifieddate", "externalid", "customform"],
            // Fewer types have these.
            ["currencyname", "currencysymbol", "discountitem", "discountrate"],
            [
                "couponcode",
                "promocode",
                "taxitem",
                "taxrate",
                "email",
                "message",
            ],
            [
                "source",
                "balance",
                "account",
                "employee",
                "linkedtrackingnumbers",
            ],
            [
                "tobeemailed",
                "tobeprinted",
                "istaxable",
                "fob",
                "nexus",
                "salesgroup",
            ],
            // Search columns, some of them for a field above by another name.
            [
                "datecreated",
                "statusref",
                "shippingamount",
                "netamountnotax",
                "amount",
            ],
            [
                "discountamount",
                "amountpaid",
                "amountremaining",
                "trackingnumbers",
            ],
            ["shipzip"],
        ].flat();
        /** The record field a search column may be another name for. */
        const RENAMED = {
            amount: "total",
            datecreated: "createddate",
            discountamount: "discounttotal",
            netamountnotax: "subtotal",
            shippingamount: "shippingcost",
            statusref: "status",
            trackingnumbers: "linkedtrackingnumbers",
        };

        // An error can quote a value, an id or a custom field.
        const refusal = (e) =>
            `THROWS: ${e?.name}: ${String(e?.message)
                .replace(
                    /cust(?:body|col|entity|item|record|script)\w+/gi,
                    "<custom>",
                )
                .replace(/\d{3,}/g, "<N>")}`;
        const lookUp = (id, columns) =>
            search.lookupFields({ columns, id, type }) ?? {};
        /** The column a refusal names, at the end of its message. */
        const namedBy = (e, columns) => {
            const name = /:\s*(\w+)\.?\s*$/.exec(String(e?.message))?.[1];
            return columns.includes(name) ? name : undefined;
        };

        const result = { "columns in all": COLUMNS.length };
        let ids;
        try {
            ids = query
                .runSuiteQL({
                    params: [CODES[type]],
                    query: "SELECT t.id AS id FROM transaction t WHERE t.type = ? AND ROWNUM <= 3",
                })
                .asMappedResults()
                .map((row) => row.id);
        } catch (e) {
            result.records = refusal(e);
            return result;
        }
        result.records = ids.length;
        if (ids.length === 0) {
            result.records =
                "0: nothing was tested, the role sees none of this type";
            return result;
        }

        // Which columns are accepted, on the first record.
        const refused = {};
        const unmatched = {};
        /** What the first record's lookup gave, for every accepted column. */
        const answers = {};
        const missing = [];
        /** Settles one set: its accepted answers and refusals, or undefined when time ran out. */
        const settle = (set) => {
            const found = {
                answers: {},
                missing: [],
                refused: {},
                unmatched: {},
            };
            const keep = (answer, columns) => {
                for (const column of columns) {
                    found.answers[column] = answer[column];
                    if (!Object.hasOwn(answer, column))
                        found.missing.push(column);
                }
            };
            let left = set;
            while (left.length > 0) {
                if (outOfTime(SETS_MS)) return undefined;
                try {
                    keep(lookUp(ids[0], left), left);
                    return found;
                } catch (e) {
                    const name = namedBy(e, left);
                    if (name === undefined) {
                        found.unmatched[left.join(", ")] = refusal(e);
                        break;
                    }
                    found.refused[name] = refusal(e).replace(name, "<column>");
                    left = left.filter((column) => column !== name);
                }
            }
            for (const column of left) {
                if (outOfTime(SETS_MS)) return undefined;
                try {
                    keep(lookUp(ids[0], [column]), [column]);
                } catch (e) {
                    found.refused[column] = refusal(e).replace(
                        column,
                        "<column>",
                    );
                }
            }
            return found;
        };
        let next = Number(from);
        while (next < COLUMNS.length) {
            const found = settle(COLUMNS.slice(next, next + SET_SIZE));
            if (!found) break;
            Object.assign(answers, found.answers);
            Object.assign(refused, found.refused);
            Object.assign(unmatched, found.unmatched);
            missing.push(...found.missing);
            next += SET_SIZE;
        }
        const accepted = Object.keys(answers);
        result["next from"] =
            next < COLUMNS.length ? next : "none, all were asked";
        result.accepted = accepted;
        result["accepted, but not in the answer"] = missing;
        /** Lists names under what they share. */
        const group = (entries) => {
            const groups = {};
            for (const [name, key] of entries) {
                groups[key] ??= [];
                groups[key].push(name);
            }
            return groups;
        };
        result.refused = group(Object.entries(refused));
        result["refusals that name no column asked for"] = unmatched;

        // What each accepted column gives, against the loaded record.
        const isEmpty = (value) =>
            value === undefined ||
            value === null ||
            value === "" ||
            (Array.isArray(value) && value.length === 0);
        const kind = (value) =>
            Array.isArray(value) ? `array of ${value.length}` : typeof value;
        const lines = (value) =>
            String(value)
                .replace(/<br\s*\/?>/gi, " ")
                .replace(/\s+/g, " ")
                .trim();
        const flag = (value) => ({ F: false, T: true })[value] ?? value;
        const compare = (column, looked, rec, fields) => {
            const own = fields.includes(column);
            const fieldId = own ? column : RENAMED[column];
            const as = own ? "" : ` (record field ${fieldId})`;
            if (!fields.includes(fieldId)) {
                return `no such record field, the lookup ${isEmpty(looked) ? "is empty" : "has a value"}`;
            }
            const value = rec.getValue({ fieldId });
            if (isEmpty(looked) && isEmpty(value)) return `both empty${as}`;
            if (isEmpty(looked)) {
                return value === 0 || value === false
                    ? `the record has ${value}, the lookup is empty${as}`
                    : `only the record has a value${as}`;
            }
            if (isEmpty(value)) return `only the lookup has a value${as}`;
            const kinds = `lookup ${kind(looked)}, record ${kind(value)}`;
            if (typeof value.getTime === "function") {
                const dateType = String(looked).includes(":")
                    ? format.Type.DATETIME
                    : format.Type.DATE;
                const parsed = format.parse({ type: dateType, value: looked });
                if (typeof parsed?.getTime !== "function") {
                    return `not comparable, ${kinds}${as}`;
                }
                const minutes = (date) => Math.floor(date.getTime() / 60000);
                const apart = minutes(parsed) - minutes(value);
                return `${apart === 0 ? "equal" : `different, ${apart} minutes apart`}${as}`;
            }
            if (typeof value === "boolean") {
                return `${flag(looked) === value ? "equal" : `different, ${kinds}`}${as}`;
            }
            if (typeof value === "number" && !Array.isArray(looked)) {
                const number = Number(String(looked).replace(/[,%]/g, ""));
                if (number === value) return `equal${as}`;
                return `${number === -value ? "equal, sign reversed" : `different, ${kinds}`}${as}`;
            }
            const values = [value].flat().map(String).join("|");
            const options = Array.isArray(looked)
                ? looked
                : [{ value: looked }];
            const join = (key) =>
                options.map((o) => String(o?.[key])).join("|");
            if (join("value") === values) return `equal${as}`;
            if (join("text") === values)
                return `equal to the lookup's text${as}`;
            if (lines(join("value")) === lines(values)) {
                return `equal but for line breaks and spaces${as}`;
            }
            return `different, ${kinds}${as}`;
        };
        const seen = Object.fromEntries(accepted.map((column) => [column, {}]));
        const notes = {};
        ids.forEach((id, index) => {
            const label = `record ${index + 1}`;
            if (accepted.length === 0) return;
            if (outOfTime()) {
                notes[label] = SKIPPED;
                return;
            }
            try {
                const answer = index === 0 ? answers : lookUp(id, accepted);
                const rec = record.load({ id, type });
                const fields = rec.getFields();
                for (const column of accepted) {
                    let verdict;
                    try {
                        verdict = compare(column, answer[column], rec, fields);
                    } catch (e) {
                        verdict = refusal(e);
                    }
                    seen[column][verdict] = (seen[column][verdict] ?? 0) + 1;
                }
                notes[label] = "compared";
            } catch (e) {
                notes[label] = refusal(e);
            }
        });
        result.loaded = notes;
        result.compared = group(
            Object.entries(seen).map(([column, verdicts]) => [
                column,
                Object.entries(verdicts)
                    .map(([verdict, times]) => `${verdict} x${times}`)
                    .join("; ") || "not compared",
            ]),
        );

        // Is a column refused in a set also refused on its own?
        const alone = {
            "accepted on its own": [],
            "not asked": [],
            refused: 0,
        };
        for (const column of Object.keys(refused)) {
            if (outOfTime()) {
                alone["not asked"].push(column);
                continue;
            }
            try {
                lookUp(ids[0], [column]);
                alone["accepted on its own"].push(column);
            } catch {
                alone.refused += 1;
            }
        }
        result["refused columns, asked again on their own"] = alone;
        result.seconds = Math.round((Date.now() - started) / 1000);
        return result;
    },
}));
```

## Results

One run per type, each with `--param from=0`.

### `--param type=salesorder`

```json
{
    "accepted": [
        "trandate",
        "tranid",
        "entity",
        "memo",
        "total",
        "status",
        "taxtotal",
        "shippingcost",
        "handlingcost",
        "approvalstatus",
        "currency",
        "exchangerate",
        "subsidiary",
        "department",
        "class",
        "location",
        "createdfrom",
        "terms",
        "shipmethod",
        "shipdate",
        "duedate",
        "salesrep",
        "otherrefnum",
        "postingperiod",
        "billaddress",
        "shipaddress",
        "lastmodifieddate",
        "externalid",
        "customform",
        "taxitem",
        "email",
        "message",
        "source",
        "account",
        "tobeemailed",
        "tobeprinted",
        "nexus",
        "datecreated",
        "statusref",
        "shippingamount",
        "netamountnotax",
        "amount",
        "discountamount",
        "amountpaid",
        "amountremaining",
        "trackingnumbers",
        "shipzip"
    ],
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty (record field discounttotal) x3": ["discountamount"],
        "both empty x2; equal x1": ["location"],
        "both empty x3": [
            "memo",
            "department",
            "createdfrom",
            "terms",
            "salesrep",
            "message"
        ],
        "equal (record field createddate) x3": ["datecreated"],
        "equal (record field linkedtrackingnumbers) x3": ["trackingnumbers"],
        "equal (record field shippingcost) x3": ["shippingamount"],
        "equal (record field total) x3": ["amount"],
        "equal but for line breaks and spaces x3": [
            "billaddress",
            "shipaddress"
        ],
        "equal to the lookup's text (record field status) x3": ["statusref"],
        "equal to the lookup's text x3": ["status", "source"],
        "equal x3": [
            "trandate",
            "tranid",
            "entity",
            "total",
            "shippingcost",
            "currency",
            "exchangerate",
            "subsidiary",
            "class",
            "shipmethod",
            "shipdate",
            "otherrefnum",
            "lastmodifieddate",
            "externalid",
            "email",
            "tobeemailed",
            "tobeprinted",
            "nexus",
            "shipzip"
        ],
        "no such record field, the lookup has a value x3": [
            "postingperiod",
            "customform",
            "account",
            "amountpaid"
        ],
        "no such record field, the lookup is empty x3": [
            "handlingcost",
            "approvalstatus",
            "duedate",
            "amountremaining"
        ],
        "only the record has a value (record field subtotal) x3": [
            "netamountnotax"
        ],
        "only the record has a value x3": ["taxitem"],
        "the record has 0, the lookup is empty x3": ["taxtotal"]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "compared",
        "record 3": "compared"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused": {
        "THROWS: SSS_INVALID_SRCH_COL: An nlobjSearchColumn contains an invalid column, or is not in proper syntax: <column>.": [
            "ssv_no_such_column",
            "subtotal",
            "createddate",
            "taxamountoverride",
            "discounttotal",
            "orderstatus",
            "currencyname",
            "currencysymbol",
            "discountitem",
            "discountrate",
            "couponcode",
            "promocode",
            "taxrate",
            "balance",
            "employee",
            "linkedtrackingnumbers",
            "istaxable",
            "fob",
            "salesgroup"
        ]
    },
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [],
        "refused": 19
    },
    "seconds": 18
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "TRAN_CASHSALE": "VIEW",
    "TRAN_CUSTCRED": "VIEW",
    "TRAN_CUSTINVC": "VIEW",
    "TRAN_CUSTPYMT": "VIEW",
    "TRAN_ESTIMATE": "VIEW",
    "TRAN_FIND": "VIEW",
    "TRAN_ITEMRCPT": "VIEW",
    "TRAN_ITEMSHIP": "VIEW",
    "TRAN_JOURNAL": "VIEW",
    "TRAN_PURCHORD": "VIEW",
    "TRAN_RTNAUTH": "VIEW",
    "TRAN_SALESORD": "VIEW",
    "TRAN_VENDBILL": "VIEW"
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
        "after": 4914,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

### The other types

`accepted` and `refused` were the same in every run below as for `salesorder` (compared by a script), so they are left out here. The permissions were the same too.

#### `--param type=purchaseorder`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty x3": [
            "class",
            "createdfrom",
            "shipmethod",
            "otherrefnum",
            "externalid",
            "message",
            "source",
            "trackingnumbers"
        ],
        "equal (record field createddate) x3": ["datecreated"],
        "equal (record field total) x3": ["amount"],
        "equal but for line breaks and spaces x3": [
            "billaddress",
            "shipaddress"
        ],
        "equal to the lookup's text (record field status) x3": ["statusref"],
        "equal to the lookup's text x3": ["status"],
        "equal x1; both empty x2": ["department"],
        "equal x3": [
            "trandate",
            "tranid",
            "entity",
            "memo",
            "total",
            "approvalstatus",
            "currency",
            "exchangerate",
            "subsidiary",
            "location",
            "terms",
            "shipdate",
            "duedate",
            "lastmodifieddate",
            "email",
            "tobeemailed",
            "tobeprinted",
            "nexus",
            "shipzip"
        ],
        "no such record field, the lookup has a value x3": [
            "postingperiod",
            "customform",
            "account",
            "amountpaid"
        ],
        "no such record field, the lookup is empty x3": [
            "taxtotal",
            "shippingcost",
            "handlingcost",
            "salesrep",
            "taxitem",
            "shippingamount",
            "netamountnotax",
            "discountamount",
            "amountremaining"
        ]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "compared",
        "record 3": "compared"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [],
        "refused": 19
    },
    "seconds": 17
}
```

#### `--param type=invoice`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty x3": [
            "memo",
            "department",
            "class",
            "location",
            "createdfrom",
            "salesrep",
            "message",
            "trackingnumbers"
        ],
        "equal (record field createddate) x3": ["datecreated"],
        "equal (record field shippingcost) x3": ["shippingamount"],
        "equal (record field total) x3": ["amount"],
        "equal but for line breaks and spaces x3": [
            "billaddress",
            "shipaddress"
        ],
        "equal to the lookup's text (record field status) x3": ["statusref"],
        "equal to the lookup's text x3": ["status"],
        "equal x2; both empty x1": ["email"],
        "equal x3": [
            "trandate",
            "tranid",
            "entity",
            "total",
            "shippingcost",
            "currency",
            "exchangerate",
            "subsidiary",
            "terms",
            "shipmethod",
            "shipdate",
            "duedate",
            "otherrefnum",
            "postingperiod",
            "lastmodifieddate",
            "externalid",
            "source",
            "account",
            "tobeemailed",
            "tobeprinted",
            "nexus",
            "amountpaid",
            "amountremaining",
            "shipzip"
        ],
        "no such record field, the lookup has a value x3": [
            "approvalstatus",
            "customform"
        ],
        "no such record field, the lookup is empty x3": ["handlingcost"],
        "only the record has a value (record field subtotal) x3": [
            "netamountnotax"
        ],
        "only the record has a value x2; both empty x1": ["discountamount"],
        "only the record has a value x3": ["taxitem"],
        "the record has 0, the lookup is empty x3": ["taxtotal"]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "compared",
        "record 3": "compared"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [],
        "refused": 19
    },
    "seconds": 9
}
```

#### `--param type=cashsale`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty (record field discounttotal) x3": ["discountamount"],
        "both empty x3": [
            "memo",
            "department",
            "location",
            "salesrep",
            "externalid",
            "message",
            "source"
        ],
        "equal (record field createddate) x3": ["datecreated"],
        "equal (record field shippingcost) x3": ["shippingamount"],
        "equal (record field subtotal) x1; only the record has a value (record field subtotal) x2": [
            "netamountnotax"
        ],
        "equal (record field total) x3": ["amount"],
        "equal but for line breaks and spaces x3": [
            "billaddress",
            "shipaddress"
        ],
        "equal to the lookup's text (record field status) x3": ["statusref"],
        "equal to the lookup's text x3": ["status"],
        "equal x1; the record has 0, the lookup is empty x2": ["taxtotal"],
        "equal x3": [
            "trandate",
            "tranid",
            "entity",
            "total",
            "shippingcost",
            "currency",
            "exchangerate",
            "subsidiary",
            "class",
            "createdfrom",
            "shipmethod",
            "shipdate",
            "otherrefnum",
            "postingperiod",
            "lastmodifieddate",
            "email",
            "account",
            "tobeemailed",
            "tobeprinted",
            "nexus",
            "shipzip"
        ],
        "no such record field, the lookup has a value x3": [
            "customform",
            "amountpaid"
        ],
        "no such record field, the lookup is empty x3": [
            "handlingcost",
            "approvalstatus",
            "terms",
            "duedate",
            "amountremaining"
        ],
        "only the lookup has a value x3": ["trackingnumbers"],
        "only the record has a value x3": ["taxitem"]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "compared",
        "record 3": "compared"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [
            "ssv_no_such_column",
            "subtotal",
            "createddate",
            "taxamountoverride",
            "discounttotal",
            "orderstatus",
            "currencyname",
            "currencysymbol",
            "discountitem",
            "discountrate",
            "couponcode",
            "promocode",
            "taxrate",
            "balance",
            "employee",
            "linkedtrackingnumbers",
            "istaxable",
            "fob",
            "salesgroup"
        ],
        "refused": 0
    },
    "seconds": 23
}
```

#### `--param type=creditmemo`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty (record field discounttotal) x3": ["discountamount"],
        "both empty x3": [
            "department",
            "class",
            "location",
            "salesrep",
            "otherrefnum",
            "externalid",
            "message",
            "source"
        ],
        "different, lookup string, record string x1; equal but for line breaks and spaces x2": [
            "billaddress"
        ],
        "equal (record field createddate) x3": ["datecreated"],
        "equal (record field shippingcost) x3": ["shippingamount"],
        "equal but for line breaks and spaces x3": ["shipaddress"],
        "equal to the lookup's text (record field status) x3": ["statusref"],
        "equal to the lookup's text x3": ["status"],
        "equal x2; both empty x1": ["email", "shipzip"],
        "equal x3": [
            "trandate",
            "tranid",
            "entity",
            "memo",
            "shippingcost",
            "currency",
            "exchangerate",
            "subsidiary",
            "shipmethod",
            "postingperiod",
            "lastmodifieddate",
            "account",
            "tobeemailed",
            "tobeprinted",
            "nexus",
            "amountpaid",
            "amountremaining"
        ],
        "equal, sign reversed (record field total) x3": ["amount"],
        "equal, sign reversed x3": ["total"],
        "no such record field, the lookup has a value x3": ["customform"],
        "no such record field, the lookup is empty x3": [
            "handlingcost",
            "approvalstatus",
            "terms",
            "shipdate",
            "duedate",
            "trackingnumbers"
        ],
        "only the lookup has a value x3": ["createdfrom"],
        "only the record has a value (record field subtotal) x3": [
            "netamountnotax"
        ],
        "only the record has a value x3": ["taxitem"],
        "the record has 0, the lookup is empty x3": ["taxtotal"]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "compared",
        "record 3": "compared"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [],
        "refused": 19
    },
    "seconds": 17
}
```

#### `--param type=returnauthorization`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty (record field discounttotal) x1": ["discountamount"],
        "both empty x1": ["department", "externalid", "message", "source"],
        "equal (record field createddate) x1": ["datecreated"],
        "equal but for line breaks and spaces x1": [
            "billaddress",
            "shipaddress"
        ],
        "equal to the lookup's text (record field status) x1": ["statusref"],
        "equal to the lookup's text x1": ["status"],
        "equal x1": [
            "trandate",
            "tranid",
            "entity",
            "memo",
            "currency",
            "exchangerate",
            "subsidiary",
            "class",
            "location",
            "createdfrom",
            "salesrep",
            "otherrefnum",
            "lastmodifieddate",
            "email",
            "tobeemailed",
            "tobeprinted",
            "nexus",
            "shipzip"
        ],
        "equal, sign reversed (record field total) x1": ["amount"],
        "equal, sign reversed x1": ["total"],
        "no such record field, the lookup has a value x1": [
            "shipmethod",
            "postingperiod",
            "customform",
            "account",
            "amountpaid"
        ],
        "no such record field, the lookup is empty x1": [
            "shippingcost",
            "handlingcost",
            "approvalstatus",
            "terms",
            "shipdate",
            "duedate",
            "shippingamount",
            "amountremaining",
            "trackingnumbers"
        ],
        "only the record has a value (record field subtotal) x1": [
            "netamountnotax"
        ],
        "only the record has a value x1": ["taxitem"],
        "the record has 0, the lookup is empty x1": ["taxtotal"]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "SKIPPED: over the 22 s budget",
        "record 3": "SKIPPED: over the 22 s budget"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [
            "ssv_no_such_column",
            "subtotal",
            "createddate",
            "taxamountoverride",
            "discounttotal",
            "orderstatus",
            "currencyname",
            "currencysymbol",
            "discountitem",
            "discountrate",
            "couponcode",
            "promocode",
            "taxrate",
            "balance",
            "employee",
            "linkedtrackingnumbers",
            "istaxable",
            "fob",
            "salesgroup"
        ],
        "refused": 0
    },
    "seconds": 27
}
```

#### `--param type=itemfulfillment`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "not compared": [
            "trandate",
            "tranid",
            "entity",
            "memo",
            "total",
            "status",
            "taxtotal",
            "shippingcost",
            "handlingcost",
            "approvalstatus",
            "currency",
            "exchangerate",
            "subsidiary",
            "department",
            "class",
            "location",
            "createdfrom",
            "terms",
            "shipmethod",
            "shipdate",
            "duedate",
            "salesrep",
            "otherrefnum",
            "postingperiod",
            "billaddress",
            "shipaddress",
            "lastmodifieddate",
            "externalid",
            "customform",
            "taxitem",
            "email",
            "message",
            "source",
            "account",
            "tobeemailed",
            "tobeprinted",
            "nexus",
            "datecreated",
            "statusref",
            "shippingamount",
            "netamountnotax",
            "amount",
            "discountamount",
            "amountpaid",
            "amountremaining",
            "trackingnumbers",
            "shipzip"
        ]
    },
    "loaded": {
        "record 1": "THROWS: INSUFFICIENT_PERMISSION: You must have  'Transactions -> Fulfill Sales Orders' view permission to view sales order fulfillments.",
        "record 2": "THROWS: INSUFFICIENT_PERMISSION: You must have  'Transactions -> Fulfill Sales Orders' view permission to view sales order fulfillments.",
        "record 3": "THROWS: INSUFFICIENT_PERMISSION: You must have  'Transactions -> Fulfill Sales Orders' view permission to view sales order fulfillments."
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [],
        "refused": 19
    },
    "seconds": 7
}
```

#### `--param type=itemreceipt`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty x2; equal x1": ["entity"],
        "both empty x3": ["department", "class", "externalid"],
        "equal (record field createddate) x3": ["datecreated"],
        "equal x2; both empty x1": ["memo"],
        "equal x3": [
            "trandate",
            "tranid",
            "currency",
            "exchangerate",
            "subsidiary",
            "location",
            "createdfrom",
            "postingperiod",
            "lastmodifieddate"
        ],
        "no such record field, the lookup has a value x3": [
            "total",
            "customform",
            "tobeemailed",
            "tobeprinted",
            "nexus",
            "amount",
            "amountpaid"
        ],
        "no such record field, the lookup is empty x2; no such record field, the lookup has a value x1": [
            "account"
        ],
        "no such record field, the lookup is empty x3": [
            "status",
            "taxtotal",
            "shippingcost",
            "handlingcost",
            "approvalstatus",
            "terms",
            "shipmethod",
            "shipdate",
            "duedate",
            "salesrep",
            "otherrefnum",
            "billaddress",
            "shipaddress",
            "taxitem",
            "email",
            "message",
            "source",
            "statusref",
            "shippingamount",
            "netamountnotax",
            "discountamount",
            "amountremaining",
            "trackingnumbers",
            "shipzip"
        ]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "compared",
        "record 3": "compared"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [],
        "refused": 19
    },
    "seconds": 21
}
```

#### `--param type=vendorbill`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty x3": ["department", "class", "location", "discountamount"],
        "equal (record field createddate) x3": ["datecreated"],
        "equal (record field total) x3": ["amount"],
        "equal but for line breaks and spaces x3": ["billaddress"],
        "equal to the lookup's text (record field status) x3": ["statusref"],
        "equal to the lookup's text x3": ["status"],
        "equal x3": [
            "trandate",
            "tranid",
            "entity",
            "memo",
            "total",
            "approvalstatus",
            "currency",
            "exchangerate",
            "subsidiary",
            "terms",
            "duedate",
            "postingperiod",
            "lastmodifieddate",
            "externalid",
            "account",
            "tobeprinted",
            "nexus"
        ],
        "no such record field, the lookup has a value x3": [
            "tobeemailed",
            "amountpaid",
            "amountremaining"
        ],
        "no such record field, the lookup is empty x3": [
            "taxtotal",
            "shippingcost",
            "handlingcost",
            "createdfrom",
            "shipmethod",
            "shipdate",
            "salesrep",
            "otherrefnum",
            "shipaddress",
            "customform",
            "taxitem",
            "email",
            "message",
            "source",
            "shippingamount",
            "netamountnotax",
            "trackingnumbers",
            "shipzip"
        ]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "compared",
        "record 3": "compared"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [],
        "refused": 19
    },
    "seconds": 21
}
```

#### `--param type=customerpayment`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty x3": ["department", "class", "location", "externalid"],
        "equal (record field createddate) x3": ["datecreated"],
        "equal (record field total) x3": ["amount"],
        "equal to the lookup's text (record field status) x3": ["statusref"],
        "equal to the lookup's text x3": ["status"],
        "equal x3": [
            "trandate",
            "tranid",
            "memo",
            "total",
            "currency",
            "exchangerate",
            "subsidiary",
            "postingperiod",
            "lastmodifieddate",
            "account",
            "nexus"
        ],
        "no such record field, the lookup has a value x3": [
            "entity",
            "customform",
            "tobeemailed",
            "tobeprinted",
            "amountpaid"
        ],
        "no such record field, the lookup is empty x3": [
            "taxtotal",
            "shippingcost",
            "handlingcost",
            "approvalstatus",
            "createdfrom",
            "terms",
            "shipmethod",
            "shipdate",
            "duedate",
            "salesrep",
            "otherrefnum",
            "billaddress",
            "shipaddress",
            "taxitem",
            "email",
            "message",
            "source",
            "shippingamount",
            "netamountnotax",
            "discountamount",
            "amountremaining",
            "trackingnumbers",
            "shipzip"
        ]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "compared",
        "record 3": "compared"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [],
        "refused": 19
    },
    "seconds": 16
}
```

#### `--param type=journalentry`

```json
{
    "accepted, but not in the answer": [],
    "columns in all": 66,
    "compared": {
        "both empty x2; equal x1": ["externalid"],
        "both empty x2; only the record has a value x1": ["createdfrom"],
        "equal (record field createddate) x3": ["datecreated"],
        "equal to the lookup's text (record field status) x2; different, lookup array of 1, record string (record field status) x1": [
            "statusref"
        ],
        "equal to the lookup's text x2; different, lookup array of 1, record string x1": [
            "status"
        ],
        "equal x2; only the lookup has a value x1": ["memo"],
        "equal x3": [
            "trandate",
            "tranid",
            "currency",
            "exchangerate",
            "subsidiary",
            "postingperiod",
            "lastmodifieddate",
            "nexus"
        ],
        "no such record field, the lookup has a value x2; no such record field, the lookup is empty x1": [
            "source"
        ],
        "no such record field, the lookup has a value x3": [
            "total",
            "approvalstatus",
            "account",
            "tobeemailed",
            "tobeprinted",
            "netamountnotax",
            "amount",
            "amountpaid"
        ],
        "no such record field, the lookup is empty x3": [
            "entity",
            "taxtotal",
            "shippingcost",
            "handlingcost",
            "department",
            "class",
            "location",
            "terms",
            "shipmethod",
            "shipdate",
            "duedate",
            "salesrep",
            "otherrefnum",
            "billaddress",
            "shipaddress",
            "customform",
            "taxitem",
            "email",
            "message",
            "shippingamount",
            "discountamount",
            "amountremaining",
            "trackingnumbers",
            "shipzip"
        ]
    },
    "loaded": {
        "record 1": "compared",
        "record 2": "compared",
        "record 3": "compared"
    },
    "next from": "none, all were asked",
    "records": 3,
    "refusals that name no column asked for": {},
    "refused columns, asked again on their own": {
        "accepted on its own": [],
        "not asked": [],
        "refused": 19
    },
    "seconds": 20
}
```

#### `--param type=estimate`

```json
{
    "columns in all": 66,
    "records": "0: nothing was tested, the role sees none of this type"
}
```

## Explanation

**Refused.** On all eleven types that had a record, the lookup refused the same columns with `SSS_INVALID_SRCH_COL`: `subtotal`, `createddate`, `taxamountoverride`, `discounttotal`, `orderstatus`, `currencyname`, `currencysymbol`, `discountitem`, `discountrate`, `couponcode`, `promocode`, `taxrate`, `balance`, `employee`, `linkedtrackingnumbers`, `istaxable`, `fob` and `salesgroup`, and the made-up column (the control). On the nine types with time to ask each one again on its own, each was refused again. All but `taxamountoverride` are body fields in Oracle's records reference, so code that loads a transaction can read them. A refusal may depend on a feature the account has off, which was not checked: the reference lists `promocode` as a search column of a transaction (C-057).

**Accepted.** The other 47 columns were accepted on every type, also where the record has no such field; the lookup is then often empty. So acceptance does not show that a value is there.

**Against the loaded record**, on ten types:

- **Equal on every record compared:** `trandate`, `tranid`, `currency`, `exchangerate`, `subsidiary`, `lastmodifieddate`, and `datecreated` for the record's `createddate`.
- **`total` has the opposite sign on a credit memo and a return authorization.** It was equal on the other types whose record has the field.
- **`taxitem` came back empty** where the record had a value (sales order, invoice, cash sale, credit memo, return authorization), and `taxtotal` came back empty where the record had 0.
- **`netamountnotax` does not replace `subtotal`**: it was empty on 12 of the 13 records with a subtotal. `discountamount` was empty on the two invoices whose record had a value for it.
- **`trackingnumbers` equalled `linkedtrackingnumbers`** on the three sales orders.
- **`status` equals the text of the lookup's option**, not its value. One journal entry differed.
- **Addresses** differ in line breaks and spaces, and one credit memo's `billaddress` in more than that.

**Limits.**

- **Estimate: nothing was tested.** The query found no estimate.
- **Item fulfillment: only which columns are accepted.** Loading the records was refused, because the role lacked the Fulfill Sales Orders permission.
- **Return authorization: one record was compared**, since time ran out; the other nine types had three each. On it and on the cash sale the refused columns were not asked again alone.
- The records are the first three the query returned, not a sample, and "both empty" proves nothing about a value.

It ran in a RESTlet. There is no `lookup-fields-transaction-types.expect.json`: the records can change between runs.

## Decision

- [`noRecordLoadForLookup`](../../rules/noRecordLoadForLookup.md): staying quiet on `subtotal` and `taxamountoverride`, and naming `datecreated` for `createddate`, was an extrapolation from invoices and assembly builds. It is now verified for the eleven types, except that the value of `datecreated` was not compared on an item fulfillment. Its comment and page say so, and name the values that differ.
- Decided in #363: the rule no longer suggests a lookup for a load that reads one of the other refused fields, or `taxitem`. `promocode`, `taxrate`, `istaxable`, `balance`, `employee` and `taxitem` are search columns of some other records in Oracle's records reference, so for a record that is not a transaction the rule still does.
