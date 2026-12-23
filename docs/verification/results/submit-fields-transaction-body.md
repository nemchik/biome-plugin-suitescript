# `record.submitFields` saves `trandate` and `shippingcost` on an estimate

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/submit-fields-transaction-body.js](../../../verification/probes/submit-fields-transaction-body.js)
- **Contradictions settled:** C-052
- **Issue:** [#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317) (spec [#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305))

## Test

```js
/**
 * What does `record.submitFields` do with `trandate` and `shippingcost` on a
 * transaction: throw, ignore them or save them? Oracle's records reference marks
 * both `nlapiSubmitField: false`, and `noRecordLoadForFieldUpdate` offers
 * `submitFields` in place of `load`, `setValue` and `save`.
 *
 * WRITES. It creates one estimate, runs the cases on it and deletes it in a
 * `finally`. An estimate, because it posts nothing to the ledger and commits no
 * stock. It borrows an active customer (already at the customer stage, so an
 * estimate cannot move it there from a lead) and an active other-charge item
 * for sale, and changes neither: the customer's stage, status and last modified date
 * are read before and after and any difference is reported. The estimate is not
 * saved unless its e-mail, fax and print boxes read back as off. User event
 * scripts and workflows on estimates run as for any save.
 *
 * The memo holds the run's prefix, so a leftover of a killed run is found by it:
 * the probe counts estimates whose memo starts with `ssv-` before it begins and
 * after it deletes its own, and never deletes one it did not create.
 *
 * Every case submits, loads the record again and compares, so the verdict never
 * rests on the return value. Controls: `memo` by `submitFields`, and `trandate`
 * and `shippingcost` by `load`, `setValue` and `save`, which shows the estimate
 * can hold the values at all. A case refused is tried once more with
 * `ignoreMandatoryFields`, in case a required field is the reason. After 24 s it
 * starts no new case, so that the delete always has time. When the save that
 * creates the estimate throws, it looks for the estimate by its memo before
 * trying again, since a failing script can leave a saved record behind.
 *
 * It prints its own dates, amounts and memo state only; ids and custom field ids
 * in an error are masked.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission TRAN_ESTIMATE FULL
 * @permission TRAN_FIND VIEW
 * @permission LIST_CUSTJOB VIEW
 * @permission LIST_ITEM VIEW
 * @permission LIST_SHIPITEM VIEW
 * @timeout 45
 * @rule noRecordLoadForFieldUpdate
 */
define(["N/format", "N/query", "N/record", "N/search"], (
    format,
    query,
    record,
    search,
) => ({
    run(_params, { scratch }) {
        const started = Date.now();
        const CASES_MS = 24000;
        const CREATE_MS = 12000;
        const TYPE = "estimate";
        const memo = `${scratch.prefix}submit-fields`;
        const result = {};
        const refusal = (e) =>
            `THROWS: ${e?.name}: ${String(e?.message)
                .split(scratch.prefix)
                .join("<prefix>")
                .replace(
                    /cust(?:body|col|entity|item|record|script)\w+/gi,
                    "<custom>",
                )
                .replace(/\d{3,}/g, "<N>")}`;
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = refusal(e);
            }
        };

        const day = (daysAgo) => {
            const now = new Date();
            return new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate() - daysAgo,
            );
        };
        const isoDay = (value) =>
            value && typeof value.getFullYear === "function"
                ? [value.getFullYear(), value.getMonth() + 1, value.getDate()]
                      .map((part) => String(part).padStart(2, "0"))
                      .join("-")
                : `not a date: ${typeof value}`;
        const idsOf = (sql) =>
            query
                .runSuiteQL({ query: sql })
                .asMappedResults()
                .map((row) => row.id);
        const leftovers = () =>
            idsOf(
                "SELECT t.id AS id FROM transaction t WHERE t.type = 'Estimate' AND t.memo LIKE 'ssv-%' AND ROWNUM <= 10",
            ).length;
        // One column at a time, so an unreadable one is named instead of losing the rest.
        const customerState = (id) => {
            const state = {};
            for (const column of [
                "stage",
                "entitystatus",
                "lastmodifieddate",
            ]) {
                try {
                    state[column] = JSON.stringify(
                        search.lookupFields({
                            columns: [column],
                            id,
                            type: "customer",
                        }),
                    );
                } catch (e) {
                    state[column] = `not readable: ${e?.name}`;
                }
            }
            return state;
        };

        t("leftover estimates before", leftovers);

        let customers = [];
        let items = [];
        t("customers to try", () => {
            customers = idsOf(
                "SELECT c.id AS id FROM customer c WHERE c.isinactive = 'F' AND c.searchstage = 'Customer' AND ROWNUM <= 3",
            );
            return customers.length;
        });
        t("items to try", () => {
            items = idsOf(
                "SELECT i.id AS id FROM item i WHERE i.isinactive = 'F' AND i.itemtype = 'OthCharge' AND i.subtype = 'Sale' AND ROWNUM <= 5",
            );
            return items.length;
        });

        let customer;
        let customerBefore;
        /** Builds and saves the estimate; returns its id. */
        const createEstimate = (customerId, itemId) => {
            const notes = {};
            const rec = record.create({ isDynamic: true, type: TYPE });
            rec.setValue({ fieldId: "entity", value: customerId });
            rec.setValue({ fieldId: "trandate", value: day(10) });
            rec.setValue({ fieldId: "memo", value: memo });
            rec.selectNewLine({ sublistId: "item" });
            for (const [fieldId, value] of [
                ["item", itemId],
                ["quantity", 1],
                ["rate", 1],
                ["amount", 1],
            ]) {
                rec.setCurrentSublistValue({
                    fieldId,
                    sublistId: "item",
                    value,
                });
            }
            rec.commitLine({ sublistId: "item" });
            // A shipping cost may need a shipping method to hold.
            try {
                const method = rec
                    .getField({ fieldId: "shipmethod" })
                    .getSelectOptions({})
                    .find((option) => option.value);
                if (method)
                    rec.setValue({
                        fieldId: "shipmethod",
                        value: method.value,
                    });
                notes["shipping method"] = method ? "set" : "none offered";
            } catch (e) {
                notes["shipping method"] = refusal(e);
            }
            try {
                rec.setValue({ fieldId: "shippingcost", value: 1 });
                notes["shipping cost"] = "set to 1";
            } catch (e) {
                notes["shipping cost"] = refusal(e);
            }
            // Last, since the customer sets these from its own preferences.
            for (const fieldId of ["tobeemailed", "tobefaxed", "tobeprinted"]) {
                try {
                    rec.setValue({ fieldId, value: false });
                } catch (e) {
                    notes[fieldId] = refusal(e);
                }
                if ([true, "T"].includes(rec.getValue({ fieldId }))) {
                    throw new Error(
                        `${fieldId} stayed on, so nothing was saved`,
                    );
                }
            }
            result["estimate as built"] = notes;
            return rec.save({ ignoreMandatoryFields: true });
        };

        // A save can throw after the record is stored (an afterSubmit script that
        // fails), so a throw is not proof that nothing is there to delete.
        const savedAnyway = () =>
            idsOf(
                `SELECT t.id AS id FROM transaction t WHERE t.type = 'Estimate' AND t.memo = '${memo}' AND ROWNUM <= 1`,
            )[0];
        let id;
        const attempts = [];
        for (const [customerId, itemId] of customers.flatMap((c) =>
            items.map((i) => [c, i]),
        )) {
            if (id || Date.now() - started > CREATE_MS) break;
            try {
                customerBefore = customerState(customerId);
                customer = customerId;
                id = createEstimate(customerId, itemId);
                result["estimate created"] = true;
            } catch (e) {
                attempts.push(refusal(e));
                try {
                    id = savedAnyway();
                } catch (unread) {
                    attempts.push(
                        `stopped: could not check for a stored estimate, look for a memo starting with "ssv-": ${refusal(unread)}`,
                    );
                    break;
                }
                if (id)
                    result["estimate created"] = "yes, though the save threw";
            }
        }
        if (attempts.length > 0)
            result["refused attempts to create"] = attempts;

        if (!id) {
            result["estimate created"] =
                "no, so no case ran and nothing to delete";
        } else {
            try {
                const read = () => {
                    const rec = record.load({ id, type: TYPE });
                    return {
                        memo: rec.getValue({ fieldId: "memo" }),
                        shippingcost: Number(
                            rec.getValue({ fieldId: "shippingcost" }),
                        ),
                        trandate: isoDay(rec.getValue({ fieldId: "trandate" })),
                    };
                };
                // The last state read, so a case need not load the record twice.
                let state;
                const shown = (field, value) =>
                    field === "memo"
                        ? String(value).replace(memo, "<memo>")
                        : value;
                /** Runs one change, then says from a fresh load what became of each field. */
                const change = (wanted, write) => {
                    if (Date.now() - started > CASES_MS) {
                        return `SKIPPED: over the ${CASES_MS / 1000} s budget`;
                    }
                    const before = state ?? read();
                    state = undefined;
                    const out = {};
                    try {
                        write({});
                        out.call = "returned";
                    } catch (e) {
                        out.call = refusal(e);
                        try {
                            write({ ignoreMandatoryFields: true });
                            out["call with ignoreMandatoryFields"] = "returned";
                        } catch (again) {
                            out["call with ignoreMandatoryFields"] =
                                refusal(again);
                        }
                    }
                    const after = read();
                    state = after;
                    for (const field of Object.keys(before)) {
                        const from = shown(field, before[field]);
                        const to = shown(field, after[field]);
                        const asked = Object.hasOwn(wanted, field);
                        if (asked && before[field] === wanted[field]) {
                            out[field] =
                                "no evidence: it already held the value";
                        } else if (asked && after[field] === wanted[field]) {
                            out[field] = `saved: ${from} to ${to}`;
                        } else if (after[field] !== before[field]) {
                            out[field] =
                                `changed${asked ? ", but not as asked" : " without being asked"}: ${from} to ${to}`;
                        } else if (asked) {
                            out[field] = `not saved: still ${from}`;
                        }
                    }
                    return out;
                };
                const submit = (values) => (options) =>
                    record.submitFields({ id, options, type: TYPE, values });

                t("as created", () => {
                    state = read();
                    return { ...state, memo: shown("memo", state.memo) };
                });
                t("submitFields memo (control)", () =>
                    change(
                        { memo: `${memo} 2` },
                        submit({ memo: `${memo} 2` }),
                    ),
                );
                t("submitFields trandate, a Date", () =>
                    change(
                        { trandate: isoDay(day(9)) },
                        submit({ trandate: day(9) }),
                    ),
                );
                t("submitFields shippingcost", () =>
                    change({ shippingcost: 2 }, submit({ shippingcost: 2 })),
                );
                t("load, setValue and save, both fields (control)", () =>
                    change(
                        { shippingcost: 3, trandate: isoDay(day(8)) },
                        (options) => {
                            const rec = record.load({ id, type: TYPE });
                            rec.setValue({
                                fieldId: "trandate",
                                value: day(8),
                            });
                            rec.setValue({ fieldId: "shippingcost", value: 3 });
                            rec.save(options);
                        },
                    ),
                );
                t(
                    "submitFields trandate, a string in the user's format",
                    () => {
                        const value = format.format({
                            type: format.Type.DATE,
                            value: day(7),
                        });
                        return change(
                            { trandate: isoDay(day(7)) },
                            submit({ trandate: value }),
                        );
                    },
                );
                t("submitFields all three in one call", () =>
                    change(
                        {
                            memo: `${memo} 3`,
                            shippingcost: 4,
                            trandate: isoDay(day(6)),
                        },
                        submit({
                            memo: `${memo} 3`,
                            shippingcost: 4,
                            trandate: day(6),
                        }),
                    ),
                );
            } finally {
                try {
                    record.delete({ id, type: TYPE });
                    result["estimate deleted"] = true;
                } catch (e) {
                    result["estimate deleted"] =
                        `NO, delete by hand the estimate whose memo starts with "ssv-": ${refusal(e)}`;
                }
            }
            t("customer after", () => {
                const after = customerState(customer);
                const unreadable = Object.keys(after).filter((key) =>
                    after[key].startsWith("not readable"),
                );
                const changed = Object.keys(after).filter(
                    (key) => after[key] !== customerBefore[key],
                );
                if (unreadable.length > 0) return { changed, unreadable };
                return changed.length > 0 ? { changed } : "unchanged";
            });
        }
        t("leftover estimates after", leftovers);
        return result;
    },
}));
```

## Results

```json
{
    "as created": {
        "memo": "<memo>",
        "shippingcost": 1,
        "trandate": "2026-12-12"
    },
    "customer after": "unchanged",
    "customers to try": 3,
    "estimate as built": {
        "shipping cost": "set to 1",
        "shipping method": "set"
    },
    "estimate created": true,
    "estimate deleted": true,
    "items to try": 5,
    "leftover estimates after": 0,
    "leftover estimates before": 0,
    "load, setValue and save, both fields (control)": {
        "call": "returned",
        "shippingcost": "saved: 2 to 3",
        "trandate": "saved: 2026-12-13 to 2026-12-14"
    },
    "submitFields all three in one call": {
        "call": "returned",
        "memo": "saved: <memo> 2 to <memo> 3",
        "shippingcost": "saved: 3 to 4",
        "trandate": "saved: 2026-12-15 to 2026-12-16"
    },
    "submitFields memo (control)": {
        "call": "returned",
        "memo": "saved: <memo> to <memo> 2"
    },
    "submitFields shippingcost": {
        "call": "returned",
        "shippingcost": "saved: 1 to 2"
    },
    "submitFields trandate, a Date": {
        "call": "returned",
        "trandate": "saved: 2026-12-12 to 2026-12-13"
    },
    "submitFields trandate, a string in the user's format": {
        "call": "returned",
        "trandate": "saved: 2026-12-14 to 2026-12-15"
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_CUSTJOB": "VIEW",
    "LIST_ITEM": "VIEW",
    "LIST_SHIPITEM": "VIEW",
    "TRAN_ESTIMATE": "FULL",
    "TRAN_FIND": "VIEW"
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
        "after": 4714,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Each case submitted, loaded the record again and compared, so no result rests on a return value.

- **`trandate` is saved**, given as a `Date` and as a string in the user's format.
- **`shippingcost` is saved.**
- **Both are saved in one call with `memo`.**
- **Controls:** `memo` by `submitFields`, and both fields by `load`, `setValue` and `save`, saved too. No case needed `ignoreMandatoryFields`, and no field changed that a case did not ask for.

Oracle's [records reference](../../../.agents/skills/netsuite-suitescript-records-reference/SKILL.md) marks both fields `nlapiSubmitField: false` on an estimate and says that attribute is "Whether the field can be updated through `submitFields()`". That is wrong for these two fields (C-052). The other fields it marks that way were not tested, nor were other transaction types.

The probe created one estimate and deleted it; no estimate of its own was left, and the customer it borrowed was unchanged.

There is no `submit-fields-transaction-body.expect.json`: the dates in the output follow the day of the run.

## Decision

C-052 is verified: the attribute does not say what `submitFields` refuses. [`noRecordLoadForFieldUpdate`](../../rules/noRecordLoadForFieldUpdate.md) keeps reporting these fields, and its page says they are saved instead of calling it unverified (#317).
