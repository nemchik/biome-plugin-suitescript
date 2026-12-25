# Governance cost of creating, updating and deleting a customer

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/governance-customer-writes.js](../../../verification/probes/governance-customer-writes.js)
- **Contradictions settled:** C-037 (extends [governance-lookup-fields](governance-lookup-fields.md))
- **Issue:** none

## Test

```js
/**
 * How many governance units do `record.submitFields` and `save` cost on a
 * customer? The SAFE guide prices a customer `submitFields` at 5 in one place
 * and 4 in another, and `save` at 10. governance-lookup-fields measured
 * `submitFields` on a custom record only (C-037).
 *
 * WRITES. One run creates ONE customer, measures the calls on it and deletes it
 * in a `finally`. It changes no record but its own: a customer has a subsidiary,
 * which it only names, and has no e-mail address or login, so nothing is mailed.
 * User event scripts and workflows on customers run as for any save, and the
 * account's customer numbering may use up a number.
 *
 * FINDING A LEFTOVER. The company name holds "suitescript-verify probe, delete
 * me", and the customer has a fixed external id, which NetSuite keeps unique, so
 * two leftovers cannot exist. The probe looks for it first and creates nothing
 * when it finds one or cannot look. It deletes only the customer whose id its own
 * save returned or, when that save threw, the one whose company name holds this
 * run's prefix.
 *
 * Controls: `lookupFields` (1) and `load` on a customer (5), both measured
 * before, and a read after each write that shows it was stored. It returns unit
 * counts and booleans, never an id. Digits, quoted text and subsidiary names in
 * an error are masked, but a script's error can say anything: read the output
 * before it goes on a page.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @contradiction C-037
 * @rule noRecordLoadForFieldUpdate
 * @permission LIST_CUSTJOB FULL
 * @permission LIST_SUBSIDIARY VIEW
 * @timeout 45
 */
define(["N/query", "N/record", "N/runtime", "N/search"], (
    query,
    record,
    runtime,
    search,
) => ({
    run(_params, { scratch }) {
        const started = Date.now();
        const CREATE_MS = 15000;
        const CASES_MS = 28000;
        const late = (limit) => Date.now() - started > limit;
        const type = "customer";
        const MARK = "suitescript-verify probe, delete me";
        const FIND_IT = `search customers for a company name containing "${MARK}"`;
        const EXTERNAL_ID = "suitescript-verify-customer-governance";
        const companyname = `${scratch.prefix}${MARK}`;
        const script = runtime.getCurrentScript();
        const result = {};
        const refusal = (e) =>
            `THROWS: ${e?.name}: ${String(e?.message)
                .split(scratch.prefix)
                .join("<prefix>")
                .replace(/(["'])(.*?)\1/g, "<text>")
                .replace(
                    /\bcust(?:body|entity|item|record|script)\w+/gi,
                    "<custom>",
                )
                .replace(/(\bsubsidiary:?\s).*/i, "$1<rest of the message>")
                .replace(/\d+/g, "<N>")
                .slice(0, 300)}`;
        const isEmpty = (value) =>
            value === undefined || value === null || value === "";

        const idsOf = (sql, params = []) =>
            query
                .runSuiteQL({ params, query: sql })
                .asMappedResults()
                .map((row) => row.id);
        /** The customers with this probe's external id: none, or one. */
        const ownCustomers = () => {
            try {
                return idsOf(
                    "SELECT c.id AS id FROM customer c WHERE c.externalid = ?",
                    [EXTERNAL_ID],
                );
            } catch {
                return search
                    .create({
                        columns: ["internalid"],
                        filters: [["externalid", "anyof", EXTERNAL_ID]],
                        type,
                    })
                    .run()
                    .getRange({ end: 2, start: 0 })
                    .map((found) => found.id);
            }
        };

        try {
            if (ownCustomers().length > 0) {
                result["not run"] =
                    `nothing was created: a customer of an earlier run is still there. Delete it by hand (${FIND_IT}), then run again.`;
                return result;
            }
        } catch (e) {
            result["not run"] =
                `nothing was created: could not look for a leftover: ${refusal(e)}`;
            return result;
        }

        let subsidiaries = [];
        try {
            subsidiaries = idsOf(
                "SELECT s.id AS id FROM subsidiary s WHERE s.isinactive = 'F' AND s.iselimination = 'F' AND ROWNUM <= 2",
            );
        } catch (e) {
            // An account without subsidiaries needs none.
            result["subsidiary query"] = refusal(e);
        }

        const units = {};
        /** Runs one call and notes its cost. Throws what the call throws. */
        const cost = (key, fn) => {
            const before = script.getRemainingUsage();
            try {
                return fn();
            } finally {
                units[key] = before - script.getRemainingUsage();
            }
        };

        let id;
        /** True from the moment a save starts until it is known to have stored nothing. */
        let mayExist = false;

        /** Builds the customer without saving it. Throws when it should not be saved. */
        const build = ({ named, subsidiary }) => {
            const rec = cost("record.create", () => record.create({ type }));
            const optional = (fieldId, value) => {
                try {
                    rec.setValue({ fieldId, value });
                } catch (e) {
                    result[`optional ${fieldId}`] = refusal(e);
                }
            };
            rec.setValue({ fieldId: "isperson", value: "F" });
            rec.setValue({ fieldId: "companyname", value: companyname });
            rec.setValue({ fieldId: "externalid", value: EXTERNAL_ID });
            if (named) {
                // Names it itself, so the account's numbering is left alone if it can be.
                optional("autoname", false);
                optional("entityid", companyname);
            }
            if (!isEmpty(subsidiary)) optional("subsidiary", subsidiary);
            if (rec.getValue({ fieldId: "companyname" }) !== companyname) {
                throw new Error(
                    "the company name did not hold, nothing was saved",
                );
            }
            if (!isEmpty(rec.getValue({ fieldId: "email" }))) {
                throw new Error(
                    "an e-mail address was filled in, nothing was saved",
                );
            }
            if ([true, "T"].includes(rec.getValue({ fieldId: "giveaccess" }))) {
                throw new Error("a login was switched on, nothing was saved");
            }
            return rec;
        };

        /** This run's customer when its save threw, which a script can cause after it was stored. */
        const savedAnyway = () => {
            const [found] = ownCustomers();
            if (found === undefined) {
                // By the exact name too, in case the external id was not stored.
                return idsOf(
                    "SELECT c.id AS id FROM customer c WHERE c.companyname = ? AND ROWNUM <= 1",
                    [companyname],
                )[0];
            }
            const held = search.lookupFields({
                columns: ["companyname"],
                id: found,
                type,
            })?.companyname;
            if (String(held).includes(scratch.prefix)) return found;
            throw new Error("a customer with the external id has another name");
        };

        const comments = () =>
            search.lookupFields({ columns: ["comments"], id, type })?.comments;
        const runCases = () => {
            const ask = (key, fn) => {
                if (late(CASES_MS)) {
                    result[key] = "SKIPPED: out of time";
                    return;
                }
                try {
                    fn();
                } catch (e) {
                    result[key] = refusal(e);
                }
            };
            ask("search.lookupFields (control)", () => {
                cost("search.lookupFields (control)", comments);
            });
            ask("record.submitFields, one field", () => {
                cost("record.submitFields, one field", () =>
                    record.submitFields({
                        id,
                        type,
                        values: { comments: "ssv one" },
                    }),
                );
                result["submitFields, one field, stored"] =
                    comments() === "ssv one";
            });
            ask("record.submitFields, two fields", () => {
                cost("record.submitFields, two fields", () =>
                    record.submitFields({
                        id,
                        type,
                        values: {
                            comments: "ssv two",
                            url: "https://example.com",
                        },
                    }),
                );
                result["submitFields, two fields, comments stored"] =
                    comments() === "ssv two";
            });
            ask("record.load and save", () => {
                const rec = cost("record.load (control)", () =>
                    record.load({ id, type }),
                );
                rec.setValue({ fieldId: "comments", value: "ssv three" });
                cost("save of the loaded customer", () =>
                    rec.save({ ignoreMandatoryFields: true }),
                );
                result["save, stored"] = comments() === "ssv three";
            });
        };

        /** Deletes this run's customer. Never throws, and never deletes another. */
        const cleanUp = () => {
            const byHand = `delete it by hand: ${FIND_IT}`;
            const KEY = "customer deleted";
            if (id === undefined && mayExist) {
                try {
                    id = savedAnyway();
                } catch (e) {
                    result[KEY] =
                        `UNKNOWN, a save threw and it could not be checked. If there is a customer, ${byHand}. ${refusal(e)}`;
                    return;
                }
            }
            if (id === undefined) {
                result[KEY] = "nothing to delete, no customer was stored";
                return;
            }
            const failures = [];
            for (let attempt = 0; attempt < 2; attempt += 1) {
                try {
                    cost("record.delete", () => record.delete({ id, type }));
                    break;
                } catch (e) {
                    failures.push(refusal(e));
                }
            }
            if (failures.length > 0) result["refused deletes"] = failures;
            result[KEY] = failures.length < 2 ? true : `NO, ${byHand}`;
            try {
                const left = ownCustomers().length;
                result["leftover customers after"] = left;
                if (left > 0) result[KEY] = `NO, ${byHand}`;
            } catch (e) {
                result["leftover customers after"] = refusal(e);
            }
        };

        const refused = [];
        try {
            const [first, second] = subsidiaries;
            const plans = [
                { named: true, subsidiary: first },
                { named: false, subsidiary: first },
            ];
            if (second !== undefined)
                plans.push({ named: true, subsidiary: second });
            for (const plan of plans) {
                if (late(CREATE_MS)) break;
                try {
                    const rec = build(plan);
                    mayExist = true;
                    id =
                        cost("save of a new customer", () =>
                            rec.save({ ignoreMandatoryFields: true }),
                        ) || undefined;
                    if (id === undefined)
                        throw new Error("the save returned no id");
                } catch (e) {
                    refused.push(refusal(e));
                    // If this throws, no other customer is begun and cleanUp looks again.
                    if (mayExist) id = savedAnyway();
                    mayExist = id !== undefined;
                }
                if (id !== undefined) break;
            }
            result["customer created"] = id !== undefined;
            if (id !== undefined) {
                try {
                    result["found by its external id"] =
                        ownCustomers().length === 1;
                } catch (e) {
                    result["found by its external id"] = refusal(e);
                }
                runCases();
            }
        } catch (e) {
            result["stopped early"] = refusal(e);
        } finally {
            if (refused.length > 0)
                result["refused attempts to create"] = refused;
            cleanUp();
        }
        result.units = units;
        result.seconds = Math.round((Date.now() - started) / 1000);
        return result;
    },
}));
```

## Results

```json
{
    "customer created": true,
    "customer deleted": true,
    "found by its external id": true,
    "leftover customers after": 0,
    "record.load and save": "THROWS: RCRD_LOCKED_BY_WF: This record has been locked by a user defined workflow.",
    "seconds": 33,
    "submitFields, one field, stored": true,
    "submitFields, two fields, comments stored": true,
    "units": {
        "record.create": 5,
        "record.delete": 10,
        "record.load (control)": 5,
        "record.submitFields, one field": 5,
        "record.submitFields, two fields": 5,
        "save of a new customer": 10,
        "search.lookupFields (control)": 1
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_CUSTJOB": "FULL",
    "LIST_SUBSIDIARY": "VIEW"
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
        "after": 4877,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

On a customer, in a RESTlet:

| Call                               | Units        |
| ---------------------------------- | ------------ |
| `record.create`                    | 5            |
| `save` of a new customer           | 10           |
| `record.submitFields`, one field   | 5            |
| `record.submitFields`, two fields  | 5            |
| `record.load` (control; see below) | 5            |
| `search.lookupFields` (control)    | 1            |
| `record.delete`                    | 10           |
| `save` of a loaded customer        | not measured |

The two controls are what [governance-lookup-fields](governance-lookup-fields.md) measured. Every figure is the one in the SAFE guide's `SKILL.md` table for a record that is not a transaction. Its governance reference (`references/02-governance-usage-units.md`) is wrong for a customer: it prices `submitFields` at 4, and a load and save at 30, where a load costs 5 and the save of a new customer 10. The upgrade skill's 10 for `submitFields` and `load`, and 20 for `save`, are wrong for these calls too.

`save` of a loaded customer has no figure, because the probe never reached it. A workflow in this sandbox had locked the new customer, and the step before the save, `record.load` or the `setValue` after it, was refused with `RCRD_LOCKED_BY_WF`. The probe notes the cost of a call that throws too, so the 5 units may be those of a refused load; they equal the earlier figure for a load that worked. `submitFields` on the same customer was stored both times, which the read after each one shows.

Not measured: any transaction. [governance-load-transaction](../../../verification/probes/governance-load-transaction.js) was written for `record.load` of a sales order and an invoice and for `search.create`. It was run twice on 2026-12-25 and timed out both times, so it has no results page.

## Decision

C-037 now has `submitFields` and `save` on a customer. `noRecordLoadForFieldUpdate` does not change: on a customer `submitFields` (5) costs no more than the `load` it replaces, before the `save`, and its message states no unit counts.

There is no `governance-customer-writes.expect.json`: the run time changes on every run, and the refusal depends on a workflow in this sandbox.

## Cleanup

The probe created one customer and deleted it; its own search afterwards found none left.
