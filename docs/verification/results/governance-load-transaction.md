# Governance cost of loading a transaction and of `search.create`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/governance-load-transaction.js](../../../verification/probes/governance-load-transaction.js)
- **Contradictions settled:** C-037 (extends [governance-lookup-fields](governance-lookup-fields.md))
- **Issue:** none

## Test

```js
/**
 * How many governance units do `record.load` of a transaction and
 * `search.create` cost? The SAFE guide prices `load` at 10 for a transaction
 * and 5 for another record, and `search.create` at 0 in one place and 5 in
 * another. governance-lookup-fields measured `load` on a customer (5) and on a
 * custom record (2) only (C-037).
 *
 * Read-only. One run takes one record type (`--param type=salesorder`) and
 * measures the remaining usage and the seconds around each call. It picks ten
 * records of the type with SuiteQL and takes the one with the fewest lines. An
 * earlier version found one with an unfiltered `N/search` and timed out, so the
 * only search that runs here is filtered on that one internal id. Controls:
 * `lookupFields` (1), `--param type=customer`, whose load cost 5, and a second
 * load, in case a repeat costs less.
 *
 * TIME. No step starts after 28 s, and no load that would end after 38 s if it
 * took as long as the slowest one; a step left out says so. A call in progress
 * cannot be stopped, so if `--param steps=all` times out, run `create`, `find`,
 * `load` and `search` one by one: that needs no deploy and shows the slow one.
 *
 * It returns units, seconds, a band for the number of lines and masked errors,
 * never an id or a value.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-037
 * @param type ^(salesorder|invoice|journalentry|customer)$
 * @param steps ^(all|create|find|load|search)$
 * @permission TRAN_FIND VIEW
 * @permission TRAN_SALESORD VIEW
 * @permission TRAN_CUSTINVC VIEW
 * @permission TRAN_JOURNAL VIEW
 * @permission LIST_CUSTJOB VIEW
 * @permission LIST_ITEM VIEW
 * @permission LIST_SHIPITEM VIEW
 * @permission LIST_SUBSIDIARY VIEW
 * @permission LIST_LOCATION VIEW
 * @permission LIST_DEPARTMENT VIEW
 * @permission LIST_CLASS VIEW
 * @timeout 45
 */
define(["N/query", "N/record", "N/runtime", "N/search"], (
    query,
    record,
    runtime,
    search,
) => ({
    run({ steps, type }) {
        const started = Date.now();
        const START_MS = 28000;
        const END_MS = 38000;
        const elapsed = () => Date.now() - started;
        const seconds = (ms) => Math.round(ms / 100) / 10;
        const script = runtime.getCurrentScript();
        const result = {};
        const wants = (...names) => steps === "all" || names.includes(steps);
        // A message can name the record or quote a value of it.
        const refusal = (e) =>
            `THROWS: ${e?.name}: ${String(e?.message)
                .replace(/(["'])(.*?)\1/g, "<text>")
                .replace(
                    /\bcust(?:body|col|entity|item|record|script)\w+/gi,
                    "<custom>",
                )
                .replace(/\d+/g, "<N>")
                .slice(0, 300)}`;

        /** Runs one call, notes its units and seconds, and returns what it gave. */
        const step = (key, fn, expectedMs = 0) => {
            if (elapsed() > START_MS || elapsed() + expectedMs > END_MS) {
                result[key] = `not started, ${seconds(elapsed())} s had passed`;
                return undefined;
            }
            const at = Date.now();
            const before = script.getRemainingUsage();
            const note = {};
            result[key] = note;
            let value;
            try {
                value = fn();
            } catch (e) {
                note.error = refusal(e);
            }
            note.units = before - script.getRemainingUsage();
            note.seconds = seconds(Date.now() - at);
            return value;
        };
        const rows = (sql, params = []) =>
            query.runSuiteQL({ params, query: sql }).asMappedResults();

        if (wants("create")) {
            step("search.create, no filter, never run", () => {
                search.create({ columns: ["internalid"], type });
            });
        }

        if (wants("find", "load", "search")) {
            const code = {
                invoice: "CustInvc",
                journalentry: "Journal",
                salesorder: "SalesOrd",
            }[type];
            const picks =
                step("find ten records (SuiteQL)", () =>
                    (code
                        ? rows(
                              "SELECT t.id AS id FROM transaction t WHERE t.type = ? AND ROWNUM <= 10",
                              [code],
                          )
                        : rows(
                              "SELECT c.id AS id FROM customer c WHERE ROWNUM <= 10",
                          )
                    ).map((row) => row.id),
                ) ?? [];
            result["records found"] = picks.length;
            let id = picks[0];
            if (code && picks.length > 0) {
                const [fewest] =
                    step("count their lines (SuiteQL)", () =>
                        rows(
                            `SELECT tl.transaction AS id, COUNT(*) AS n FROM transactionline tl WHERE tl.transaction IN (${picks.map(() => "?").join(", ")}) GROUP BY tl.transaction`,
                            picks,
                        ).sort((a, b) => Number(a.n) - Number(b.n)),
                    ) ?? [];
                if (fewest) {
                    id = fewest.id;
                    const n = Number(fewest.n);
                    result["lines of the one used"] =
                        n <= 20
                            ? "20 or fewer"
                            : n <= 200
                              ? "21 to 200"
                              : "over 200";
                }
            }

            if (id !== undefined && wants("load")) {
                let slowest = 0;
                for (const [key, options] of [
                    ["record.load", {}],
                    ["record.load, again", {}],
                    ["record.load, dynamic", { isDynamic: true }],
                ]) {
                    const at = Date.now();
                    step(
                        key,
                        () => {
                            record.load({ id, type, ...options });
                        },
                        slowest,
                    );
                    slowest = Math.max(slowest, Date.now() - at);
                }
            }

            if (id !== undefined && wants("search")) {
                step("search.lookupFields (control)", () => {
                    search.lookupFields({ columns: ["internalid"], id, type });
                });
                const created = step("search.create, filtered on one id", () =>
                    search.create({
                        columns: ["internalid"],
                        filters: [["internalid", "anyof", id]],
                        type,
                    }),
                );
                const set =
                    created &&
                    step("run() of that search", () => created.run());
                if (set) {
                    const found = step("getRange() of one row", () =>
                        set.getRange({ end: 1, start: 0 }),
                    );
                    result["the search found it"] = found?.length === 1;
                }
            }
        }
        result.seconds = seconds(elapsed());
        return result;
    },
}));
```

## Results

Four runs, one for each `--param type=`, all with every step.

`salesorder`:

```json
{
    "count their lines (SuiteQL)": {
        "seconds": 0.5,
        "units": 10
    },
    "find ten records (SuiteQL)": {
        "seconds": 0.8,
        "units": 10
    },
    "getRange() of one row": {
        "seconds": 0,
        "units": 10
    },
    "lines of the one used": "20 or fewer",
    "record.load": {
        "seconds": 5.5,
        "units": 10
    },
    "record.load, again": {
        "seconds": 0.5,
        "units": 10
    },
    "record.load, dynamic": {
        "seconds": 0.5,
        "units": 10
    },
    "records found": 10,
    "run() of that search": {
        "seconds": 0,
        "units": 0
    },
    "search.create, filtered on one id": {
        "seconds": 0,
        "units": 0
    },
    "search.create, no filter, never run": {
        "seconds": 0,
        "units": 0
    },
    "search.lookupFields (control)": {
        "seconds": 0.5,
        "units": 1
    },
    "seconds": 8.4,
    "the search found it": true
}
```

`invoice`:

```json
{
    "count their lines (SuiteQL)": {
        "seconds": 0,
        "units": 10
    },
    "find ten records (SuiteQL)": {
        "seconds": 0.7,
        "units": 10
    },
    "getRange() of one row": {
        "seconds": 0,
        "units": 10
    },
    "lines of the one used": "20 or fewer",
    "record.load": {
        "seconds": 2.7,
        "units": 10
    },
    "record.load, again": {
        "seconds": 0.8,
        "units": 10
    },
    "record.load, dynamic": {
        "seconds": 0.7,
        "units": 10
    },
    "records found": 10,
    "run() of that search": {
        "seconds": 0,
        "units": 0
    },
    "search.create, filtered on one id": {
        "seconds": 0,
        "units": 0
    },
    "search.create, no filter, never run": {
        "seconds": 0,
        "units": 0
    },
    "search.lookupFields (control)": {
        "seconds": 0.5,
        "units": 1
    },
    "seconds": 5.4,
    "the search found it": true
}
```

`journalentry`:

```json
{
    "count their lines (SuiteQL)": {
        "seconds": 0.6,
        "units": 10
    },
    "find ten records (SuiteQL)": {
        "seconds": 0.1,
        "units": 10
    },
    "getRange() of one row": {
        "seconds": 0,
        "units": 10
    },
    "lines of the one used": "20 or fewer",
    "record.load": {
        "seconds": 7.9,
        "units": 10
    },
    "record.load, again": {
        "seconds": 0.4,
        "units": 10
    },
    "record.load, dynamic": {
        "seconds": 0.2,
        "units": 10
    },
    "records found": 10,
    "run() of that search": {
        "seconds": 0,
        "units": 0
    },
    "search.create, filtered on one id": {
        "seconds": 0,
        "units": 0
    },
    "search.create, no filter, never run": {
        "seconds": 0,
        "units": 0
    },
    "search.lookupFields (control)": {
        "seconds": 0.4,
        "units": 1
    },
    "seconds": 9.7,
    "the search found it": true
}
```

`customer` (the control: its load was measured before):

```json
{
    "find ten records (SuiteQL)": {
        "seconds": 0.3,
        "units": 10
    },
    "getRange() of one row": {
        "seconds": 0,
        "units": 10
    },
    "record.load": {
        "seconds": 1.6,
        "units": 5
    },
    "record.load, again": {
        "seconds": 0.3,
        "units": 5
    },
    "record.load, dynamic": {
        "seconds": 0.3,
        "units": 5
    },
    "records found": 10,
    "run() of that search": {
        "seconds": 0,
        "units": 0
    },
    "search.create, filtered on one id": {
        "seconds": 0,
        "units": 0
    },
    "search.create, no filter, never run": {
        "seconds": 0,
        "units": 0
    },
    "search.lookupFields (control)": {
        "seconds": 0.1,
        "units": 1
    },
    "seconds": 2.5,
    "the search found it": true
}
```

The permissions were the same in every run. The usage is the sales order run's.

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_CLASS": "VIEW",
    "LIST_CUSTJOB": "VIEW",
    "LIST_DEPARTMENT": "VIEW",
    "LIST_ITEM": "VIEW",
    "LIST_LOCATION": "VIEW",
    "LIST_SHIPITEM": "VIEW",
    "LIST_SUBSIDIARY": "VIEW",
    "TRAN_CUSTINVC": "VIEW",
    "TRAN_FIND": "VIEW",
    "TRAN_JOURNAL": "VIEW",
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
        "after": 4939,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

In a RESTlet, in governance units:

| Call                                              | Sales order | Invoice | Journal entry | Customer |
| ------------------------------------------------- | ----------- | ------- | ------------- | -------- |
| `record.load`                                     | 10          | 10      | 10            | 5        |
| `record.load`, the same record again              | 10          | 10      | 10            | 5        |
| `record.load`, `isDynamic: true`                  | 10          | 10      | 10            | 5        |
| `search.create`, no filter, never run             | 0           | 0       | 0             | 0        |
| `search.create`, filtered on one id               | 0           | 0       | 0             | 0        |
| `run()` of that search                            | 0           | 0       | 0             | 0        |
| `getRange()` of one row                           | 10          | 10      | 10            | 10       |
| `search.lookupFields`, one column (control)       | 1           | 1       | 1             | 1        |
| `query.runSuiteQL`, each of the probe's own calls | 10          | 10      | 10            | 10       |

**`record.load`.** The SAFE guide's `SKILL.md` table is right: 10 for a transaction and 5 for another record. A second load of the same record costs the same. Two other SAFE guide files give one figure for every record: `references/02-governance-usage-units.md` says 10, which is wrong for a customer, and `references/appendices/appendix-customtool-runtime.md` says 5, which is wrong for these transactions. The upgrade skill's 10 is right for a transaction only.

**`search.create`.** The `SKILL.md` table says `search.create()` 0, `Search.run()` 0 and `ResultSet.getRange()` 10, and all three hold. The custom tool appendix says 5 for `search.create()`: it cost 0 here. That appendix is about custom tools and this ran in a RESTlet, so a custom tool's own figure was not measured. The upgrade skill's `references/breaking-changes.md` says 10 for `search.create`, which is wrong. The governance reference and the upgrade skill's `SKILL.md` say 10 for `search.create().run()`: that call cost 0, and the 10 came with `getRange()`, which reads the rows.

Not measured: `create`, `save`, `submitFields` and `delete` on a transaction, other transaction types, `ResultSet.each`, a `getRange()` of more than one row, and any other script type.

**The earlier version.** The first version of this probe looked for a customer, a sales order and an invoice in one run, each with a search that had no filter. It ran twice on 2026-12-25 and timed out both times (`SSS_REQUEST_TIME_EXCEEDED`). This version takes one type for each run, picks the record with a SuiteQL query limited by `ROWNUM`, runs only a search filtered on that one id, and has a time budget. Its runs took 2.5 to 9.7 s. The unfiltered search is the probable cause of the timeouts, not a proven one, because more than that changed. Creating an unfiltered search is not slow by itself: it took 0 s here when it was never run.

## Decision

C-037 now has `record.load` on a transaction and `search.create`. No rule changes. `noRecordLoadForLookup` keeps its message, which states no unit counts: `lookupFields` (1) cost less than `load` on every type measured. Its source comment and that of `noRecordLoadForFieldUpdate` cite this page.

There is no `governance-load-transaction.expect.json`: the seconds change on every run, and the number of records found and the line band depend on the account's data.
