# `commit()` on a dynamic-mode address subrecord of a contact

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/address-subrecord-commit.js](../../../verification/probes/address-subrecord-commit.js)
- **Contradictions settled:** none
- **Issue:** none

## Test

```js
/**
 * Does a dynamic-mode address subrecord need `commit()` before its line is
 * committed and the record saved? The upgrade skill says subrecords have no
 * `commit` in SuiteScript 2.1; suitescript-1-methods showed a dynamic-mode one
 * has it, and not what it does. Oracle's pages and the type definitions
 * document neither.
 *
 * TYPE. `--param type=contact`, `vendor` or `partner`: one run uses one. A
 * customer cannot be used, since a workflow in the sandbox locks a new one
 * against loading and saving (governance-customer-writes).
 *
 * WRITES. One run creates ONE record of that type with one address, runs the
 * cases on it and deletes it in a `finally`, its addresses with it. It changes no
 * record but its own: the record has a subsidiary, which it only names, belongs
 * to no company, and has no e-mail address or login. User event scripts and
 * workflows on the type run as for any save, and the account's numbering may use
 * up a number.
 *
 * FINDING A LEFTOVER. The company name (a contact's name) holds
 * "suitescript-verify probe, delete me", and the record has a fixed external id
 * for its type, which NetSuite keeps unique, so two leftovers of a type cannot
 * exist. The probe looks for it first and creates nothing when it finds one or
 * cannot look. It deletes only the record whose id its own save returned or, when
 * that save threw, the one whose name holds this run's prefix.
 *
 * CASES. `--param from=control` the first time: it loads the new record, changes
 * its comments and saves it, with no address touched. When that is refused, no
 * case could answer, so none runs and another type is needed. Each case then
 * loads the record in dynamic mode, sets an address, saves, loads it again and
 * compares the address with what was set. Cases 0 and 1 add a line without and
 * with `commit()`; 2 and 3 edit the first address the same two ways. Controls:
 * the first address is set in standard mode, which has no `commit`, and case 4
 * calls `commit()` but not `commitLine`.
 *
 * TIME. The first case starts within 26 s, and another only when it would leave
 * time to delete the record, going by the slowest one so far. `next from` gives
 * the value for `--param from=` in the next run, so a slow run costs no deploy;
 * a number leaves the control out.
 *
 * It prints counts, booleans, seconds and its own made-up address texts, never an
 * id. Digits, quoted text and subsidiary names in an error are masked, but a
 * script's error can say anything: read the output before it goes on a page.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @param type ^(contact|vendor|partner)$
 * @param from ^(control|[0-4])$
 * @rule noSubrecordCommit
 * @permission LIST_CONTACT FULL
 * @permission LIST_VENDOR FULL
 * @permission LIST_PARTNER FULL
 * @permission LIST_SUBSIDIARY VIEW
 * @timeout 45
 */
define(["N/query", "N/record", "N/search"], (query, record, search) => ({
    run({ from, type }, { scratch }) {
        const started = Date.now();
        const CREATE_MS = 15000;
        const CASES_MS = 26000;
        const END_MS = 36000;
        const late = (limit) => Date.now() - started > limit;
        // A contact has no company name of its own.
        const nameField = type === "contact" ? "entityid" : "companyname";
        const sublistId = "addressbook";
        const SUBRECORD = { fieldId: "addressbookaddress", sublistId };
        const MARK = "suitescript-verify probe, delete me";
        const FIND_IT = `search ${type}s for a ${nameField} containing "${MARK}"`;
        const EXTERNAL_ID = `suitescript-verify-address-commit-${type}`;
        const name = `${scratch.prefix}${MARK}`;
        const result = {};
        const seconds = {};
        /** Runs one step and notes how long it took, also when it throws. */
        const timed = (key, fn) => {
            const at = Date.now();
            try {
                return fn();
            } finally {
                seconds[key] = Math.round((Date.now() - at) / 100) / 10;
            }
        };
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
        /** The records with this probe's external id: none, or one. */
        const ownRecords = () => {
            try {
                return idsOf(
                    `SELECT e.id AS id FROM ${type} e WHERE e.externalid = ?`,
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
            if (ownRecords().length > 0) {
                result["not run"] =
                    `nothing was created: a ${type} of an earlier run is still there. Delete it by hand (${FIND_IT}), then run again.`;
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

        const FIRST = { addr1: "ssv first street", city: "ssv first city" };
        const setAddress = (address, values) => {
            for (const [fieldId, value] of Object.entries(values)) {
                address.setValue({ fieldId, value });
            }
        };

        let id;
        /** True from the moment a save starts until it is known to have stored nothing. */
        let mayExist = false;

        /** Builds the record without saving it. Throws when it should not be saved. */
        const build = ({ address = true, named, subsidiary }) => {
            const rec = record.create({ type });
            const optional = (fieldId, value) => {
                try {
                    rec.setValue({ fieldId, value });
                } catch (e) {
                    result[`optional ${fieldId}`] = refusal(e);
                }
            };
            if (type !== "contact") {
                rec.setValue({ fieldId: "isperson", value: "F" });
            } else if (!named) {
                optional("firstname", "ssv probe");
                optional("lastname", "delete me");
            }
            rec.setValue({ fieldId: nameField, value: name });
            rec.setValue({ fieldId: "externalid", value: EXTERNAL_ID });
            if (named && type !== "contact") {
                // Names it itself, so the account's numbering is left alone if it can be.
                optional("autoname", false);
                optional("entityid", name);
            }
            if (!isEmpty(subsidiary)) optional("subsidiary", subsidiary);
            if (address) {
                rec.setSublistValue({
                    fieldId: "label",
                    line: 0,
                    sublistId,
                    value: "ssv first",
                });
                setAddress(rec.getSublistSubrecord({ ...SUBRECORD, line: 0 }), {
                    country: "US",
                    ...FIRST,
                });
            }
            if (rec.getValue({ fieldId: nameField }) !== name) {
                throw new Error("the name did not hold, nothing was saved");
            }
            if (!isEmpty(rec.getValue({ fieldId: "email" }))) {
                throw new Error(
                    "an e-mail address was filled in, nothing was saved",
                );
            }
            if (
                type !== "contact" &&
                [true, "T"].includes(rec.getValue({ fieldId: "giveaccess" }))
            ) {
                throw new Error("a login was switched on, nothing was saved");
            }
            return rec;
        };

        /** This run's record when its save threw, which a script can cause after it was stored. */
        const savedAnyway = () => {
            const [found] = ownRecords();
            if (found === undefined) {
                // By the exact name too, in case the external id was not stored.
                return idsOf(
                    `SELECT e.id AS id FROM ${type} e WHERE e.${nameField} = ? AND ROWNUM <= 1`,
                    [name],
                )[0];
            }
            const held = search.lookupFields({
                columns: [nameField],
                id: found,
                type,
            })?.[nameField];
            if (String(held).includes(scratch.prefix)) return found;
            throw new Error("a record with the external id has another name");
        };

        /** Every address of a record open in standard mode. */
        const addressesOf = (rec) => {
            const count = rec.getLineCount({ sublistId });
            return Array.from({ length: count }, (_, line) => {
                const address = rec.getSublistSubrecord({ ...SUBRECORD, line });
                return {
                    addr1: address.getValue({ fieldId: "addr1" }) || "empty",
                    city: address.getValue({ fieldId: "city" }) || "empty",
                };
            });
        };

        const saved = () => addressesOf(record.load({ id, type }));
        /** What the last case left, so the next one need not load it again. */
        let known;

        /**
         * Loads the record and saves it with no address touched. Says whether that
         * worked, since no case can answer on a type a workflow or script locks.
         */
        const plainSave = () => {
            const out = {};
            result["plain load and save (control)"] = out;
            let at = "load";
            try {
                const rec = record.load({ id, type });
                out[at] = "worked";
                at = "set comments";
                rec.setValue({ fieldId: "comments", value: "ssv plain save" });
                out[at] = "worked";
                at = "save";
                rec.save({ ignoreMandatoryFields: true });
                out[at] = "worked";
                return true;
            } catch (e) {
                out[at] = refusal(e);
                return false;
            }
        };

        const CASES = [
            { commit: false, key: "0: new line, no commit()" },
            { commit: true, key: "1: new line, commit()" },
            { commit: false, edit: true, key: "2: edited line, no commit()" },
            { commit: true, edit: true, key: "3: edited line, commit()" },
            {
                commit: true,
                key: "4: new line, commit() but no commitLine (control)",
                noLine: true,
            },
        ];
        const runCase = ({ commit, edit, noLine }, number) => {
            const out = {};
            const wanted = {
                addr1: `ssv street of case ${number}`,
                city: `ssv city of case ${number}`,
            };
            const before = known ?? saved();
            known = undefined;
            // The first address is told by its position, since a case changes its texts.
            const rec = record.load({ id, isDynamic: true, type });
            if (edit) rec.selectLine({ line: 0, sublistId });
            else rec.selectNewLine({ sublistId });
            const address = rec.getCurrentSublistSubrecord(SUBRECORD);
            if (!edit) address.setValue({ fieldId: "country", value: "US" });
            setAddress(address, wanted);
            if (commit) {
                const returned = address.commit();
                out["commit() returned"] =
                    returned === null ? "null" : typeof returned;
            }
            if (!noLine) rec.commitLine({ sublistId });
            rec.save({ ignoreMandatoryFields: true });
            const after = saved();
            known = after;
            out["lines before and after"] = [before.length, after.length];
            out["address saved"] = after.some(
                (line) =>
                    line.addr1 === wanted.addr1 && line.city === wanted.city,
            );
            // Only this probe's record is read, so these are the texts it set.
            out["addresses after"] = after;
            return out;
        };

        const runCases = () => {
            if (from === "control" && !timed("control", plainSave)) {
                result["next from"] =
                    `none: a ${type} cannot be loaded and saved here, so no case ran. Try another --param type.`;
                return;
            }
            const first = from === "control" ? 0 : Number(from);
            let slowest = 0;
            for (let number = first; number < CASES.length; number += 1) {
                const ends = Date.now() - started + slowest;
                if (late(CASES_MS) || (slowest > 0 && ends > END_MS)) {
                    result["next from"] = String(number);
                    return;
                }
                const { key } = CASES[number];
                const at = Date.now();
                try {
                    if (known === undefined) {
                        known = saved();
                        if (number === first) {
                            // The lines before any case touched them.
                            result[
                                "first address saved in standard mode (control)"
                            ] =
                                known.length === 1 &&
                                known[0].addr1 === FIRST.addr1 &&
                                known[0].city === FIRST.city;
                        }
                    }
                    result[key] = timed(key, () =>
                        runCase(CASES[number], number),
                    );
                } catch (e) {
                    result[key] = refusal(e);
                }
                // Deleting takes time too, so one second is added.
                slowest = Math.max(slowest, Date.now() - at + 1000);
            }
            result["next from"] = "none, every case ran";
        };

        /** Deletes this run's record. Never throws, and never deletes another. */
        const cleanUp = () => {
            const byHand = `delete it by hand: ${FIND_IT}`;
            const KEY = `${type} deleted`;
            const LEFT = `leftover ${type}s after`;
            if (id === undefined && mayExist) {
                try {
                    id = savedAnyway();
                } catch (e) {
                    result[KEY] =
                        `UNKNOWN, a save threw and it could not be checked. If there is a ${type}, ${byHand}. ${refusal(e)}`;
                    return;
                }
            }
            if (id === undefined) {
                result[KEY] = `nothing to delete, no ${type} was stored`;
                return;
            }
            const failures = [];
            for (let attempt = 0; attempt < 2; attempt += 1) {
                try {
                    timed("delete", () => record.delete({ id, type }));
                    break;
                } catch (e) {
                    failures.push(refusal(e));
                }
            }
            if (failures.length > 0) result["refused deletes"] = failures;
            result[KEY] = failures.length < 2 ? true : `NO, ${byHand}`;
            try {
                const left = ownRecords().length;
                result[LEFT] = left;
                if (left > 0) result[KEY] = `NO, ${byHand}`;
            } catch (e) {
                result[LEFT] = refusal(e);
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
            // Without the first address cases 0, 1 and 4 can still answer.
            plans.push({ address: false, named: true, subsidiary: first });
            for (const plan of plans) {
                if (late(CREATE_MS)) break;
                try {
                    const rec = timed("create", () => build(plan));
                    mayExist = true;
                    id =
                        timed("save of the new record", () =>
                            rec.save({ ignoreMandatoryFields: true }),
                        ) || undefined;
                    if (id === undefined)
                        throw new Error("the save returned no id");
                } catch (e) {
                    refused.push(refusal(e));
                    // If this throws, no other record is begun and cleanUp looks again.
                    if (mayExist) id = savedAnyway();
                    mayExist = id !== undefined;
                }
                if (id !== undefined) break;
            }
            result[`${type} created`] = id !== undefined;
            if (id !== undefined) {
                try {
                    result["found by its external id"] =
                        ownRecords().length === 1;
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
        seconds.total = Math.round((Date.now() - started) / 100) / 10;
        result.seconds = seconds;
        return result;
    },
}));
```

## Results

One run, with `--param type=contact` and `--param from=control`.

```json
{
    "0: new line, no commit()": {
        "address saved": true,
        "addresses after": [
            {
                "addr1": "ssv first street",
                "city": "ssv first city"
            },
            {
                "addr1": "ssv street of case 0",
                "city": "ssv city of case 0"
            }
        ],
        "lines before and after": [1, 2]
    },
    "1: new line, commit()": {
        "address saved": true,
        "addresses after": [
            {
                "addr1": "ssv first street",
                "city": "ssv first city"
            },
            {
                "addr1": "ssv street of case 0",
                "city": "ssv city of case 0"
            },
            {
                "addr1": "ssv street of case 1",
                "city": "ssv city of case 1"
            }
        ],
        "commit() returned": "null",
        "lines before and after": [2, 3]
    },
    "2: edited line, no commit()": {
        "address saved": true,
        "addresses after": [
            {
                "addr1": "ssv street of case 2",
                "city": "ssv city of case 2"
            },
            {
                "addr1": "ssv street of case 0",
                "city": "ssv city of case 0"
            },
            {
                "addr1": "ssv street of case 1",
                "city": "ssv city of case 1"
            }
        ],
        "lines before and after": [3, 3]
    },
    "3: edited line, commit()": {
        "address saved": true,
        "addresses after": [
            {
                "addr1": "ssv street of case 3",
                "city": "ssv city of case 3"
            },
            {
                "addr1": "ssv street of case 0",
                "city": "ssv city of case 0"
            },
            {
                "addr1": "ssv street of case 1",
                "city": "ssv city of case 1"
            }
        ],
        "commit() returned": "null",
        "lines before and after": [3, 3]
    },
    "4: new line, commit() but no commitLine (control)": {
        "address saved": false,
        "addresses after": [
            {
                "addr1": "ssv street of case 3",
                "city": "ssv city of case 3"
            },
            {
                "addr1": "ssv street of case 0",
                "city": "ssv city of case 0"
            },
            {
                "addr1": "ssv street of case 1",
                "city": "ssv city of case 1"
            }
        ],
        "commit() returned": "null",
        "lines before and after": [3, 3]
    },
    "contact created": true,
    "contact deleted": true,
    "first address saved in standard mode (control)": true,
    "found by its external id": true,
    "leftover contacts after": 0,
    "next from": "none, every case ran",
    "plain load and save (control)": {
        "load": "worked",
        "save": "worked",
        "set comments": "worked"
    },
    "seconds": {
        "0: new line, no commit()": 0.5,
        "1: new line, commit()": 0.6,
        "2: edited line, no commit()": 0.6,
        "3: edited line, commit()": 0.5,
        "4: new line, commit() but no commitLine (control)": 0.5,
        "control": 1.3,
        "create": 0.9,
        "delete": 2.7,
        "save of the new record": 4.4,
        "total": 12.7
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_CONTACT": "FULL",
    "LIST_PARTNER": "FULL",
    "LIST_SUBSIDIARY": "VIEW",
    "LIST_VENDOR": "FULL"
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
        "after": 4775,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

On a contact loaded in dynamic mode, with the address from `getCurrentSublistSubrecord`:

| Case                                       | `commit()` returned | Address saved |
| ------------------------------------------ | ------------------- | ------------- |
| New line, no `commit()`, `commitLine()`    | not called          | yes           |
| New line, `commit()`, `commitLine()`       | `null`              | yes           |
| Edited line, no `commit()`, `commitLine()` | not called          | yes           |
| Edited line, `commit()`, `commitLine()`    | `null`              | yes           |
| New line, `commit()`, no `commitLine()`    | `null`              | no            |

So `commit()` on the subrecord was not needed, and the saved addresses were the same with and without it. It does not replace `commitLine()` either: without that call the new line was lost, and the save gave no error.

The controls worked: the contact could be loaded and saved with no address touched, and its first address, set in standard mode with no `commit()` (a standard-mode subrecord has none, [suitescript-1-methods](suitescript-1-methods.md)), was saved with the record.

The upgrade skill (`references/breaking-changes.md`, "13. Subrecord Scripting") says "No commit needed" and that a subrecord saves automatically with its parent. The first part holds here. It also says that `commit()` does not exist, which is wrong in dynamic mode, as suitescript-1-methods showed. Its dynamic-mode sample leaves out `commitLine()`. This run shows that a new address line needs it, though the only case without `commitLine()` did call `commit()`.

Not tested: a customer (a workflow in this sandbox locks a new one, [governance-customer-writes](governance-customer-writes.md)), a vendor, a partner, any other subrecord such as inventory detail, `cancel()`, an edited line without `commitLine()`, and any script type but a RESTlet.

## Decision

`noSubrecordCommit` does not change. It reports only a standard-mode record's subrecord, where the call throws, and its message ("it is saved with its parent record, so remove the call") agrees with the first address, which was saved that way. It still leaves a dynamic-mode `commit()` alone: the call does no harm, and that it is never needed is shown for a contact's address only. Its source comment and its page cite this result.

There is no `address-subrecord-commit.expect.json`: the seconds change on every run.

## Cleanup

The probe created one contact and deleted it; its own search afterwards found none left.
