# `query.runSuiteQLPaged` without a unique `ORDER BY`: duplicate or missing rows

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/suiteql-paged-order-by.js](../../../verification/probes/suiteql-paged-order-by.js)
- **Contradictions settled:** none
- **Issue:** [#208](https://github.com/nemchik/biome-plugin-suitescript/issues/208)

Oracle's [query.runSuiteQLPaged](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157960586441.html) page: "You must specify a sorting order in the query definition when using this method to avoid duplicate or missing results. The query definition must provide a unique and unambiguous sorting order with a specified precedence." `requireOrderByForPagedSuiteQL` reports a literal paged query with no `ORDER BY` as `error` (ADR 0013: a silent wrong result). The runner cleaned up the probe's sandbox objects after the run.

## Test

```js
/**
 * Does `query.runSuiteQLPaged` return duplicate or missing rows without a
 * unique ORDER BY? Oracle's `query.runSuiteQLPaged` page: "You must specify a
 * sorting order in the query definition when using this method to avoid
 * duplicate or missing results."
 *
 * Read-only, on customers (LIST_CUSTJOB VIEW, the same set as
 * search-createcolumn-string, so no new execution role). It reads the lowest
 * customer ids sorted (`FETCH FIRST`, verified in suiteql-syntax), keeps the
 * first `ROWS` as the reference set, and pages queries bounded to that set
 * with a small page size, several passes per variant: no ORDER BY, DISTINCT with no ORDER BY, a non-unique ORDER BY
 * (`isinactive`, all ties) and a unique ORDER BY (`id`, the control). Each pass
 * is compared with the reference set: duplicates, missing and extra rows, and
 * whether its order matches the first pass of its variant. It returns counts
 * and booleans only, never an id. A time budget skips the passes left when
 * the slot's 45 seconds run short.
 *
 * "Not reproduced" (no duplicate or missing row in any pass) is a valid
 * result: Oracle's claim is that it can happen, not that it always does.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule requireOrderByForPagedSuiteQL
 * @permission LIST_CUSTJOB VIEW
 */
define(["N/query", "N/runtime"], (query, runtime) => ({
    run() {
        const ROWS = 150;
        const PAGE_SIZE = 10;
        const BUDGET_MS = 33000;
        const started = Date.now();
        const script = runtime.getCurrentScript();
        const result = { pageSize: PAGE_SIZE };

        let reference;
        try {
            const all = query
                .runSuiteQL({
                    query: `SELECT c.id AS id FROM customer c ORDER BY c.id FETCH FIRST ${ROWS + 1} ROWS ONLY`,
                })
                .asMappedResults()
                .map((r) => String(r.id));
            reference = all.slice(0, ROWS);
            result.referenceRows = reference.length;
            result.referenceCapped = all.length > ROWS;
        } catch (e) {
            result.reference = `THROWS: ${e.name}: ${e.message}`;
            return result;
        }
        if (reference.length < PAGE_SIZE * 2) {
            result.note = "fewer customers than two pages: nothing to compare";
            return result;
        }
        const bound = reference[reference.length - 1];
        const refSet = new Set(reference);

        const where = "WHERE c.id <= ?";
        const variants = {
            distinctNoOrderBy: `SELECT DISTINCT c.id AS id, c.isinactive AS ia FROM customer c ${where}`,
            nonUniqueOrderBy: `SELECT c.id AS id FROM customer c ${where} ORDER BY c.isinactive`,
            noOrderBy: `SELECT c.id AS id FROM customer c ${where}`,
            uniqueOrderBy: `SELECT c.id AS id FROM customer c ${where} ORDER BY c.id`,
        };
        const plan = [
            "noOrderBy",
            "nonUniqueOrderBy",
            "uniqueOrderBy",
            "distinctNoOrderBy",
            "noOrderBy",
            "nonUniqueOrderBy",
            "noOrderBy",
            "distinctNoOrderBy",
            "uniqueOrderBy",
            "nonUniqueOrderBy",
        ];

        const firstOrder = {};
        const passes = [];
        for (const variant of plan) {
            if (Date.now() - started > BUDGET_MS) {
                passes.push({ skipped: "time budget", variant });
                continue;
            }
            const pass = { variant };
            const unitsBefore = script.getRemainingUsage();
            const passStart = Date.now();
            try {
                const paged = query.runSuiteQLPaged({
                    pageSize: PAGE_SIZE,
                    params: [bound],
                    query: variants[variant],
                });
                pass.count = paged.count;
                pass.pages = paged.pageRanges.length;
                const ids = [];
                for (let index = 0; index < paged.pageRanges.length; index++) {
                    const page = paged.fetch({ index });
                    for (const row of page.data.results)
                        ids.push(String(row.values[0]));
                }
                const seen = new Set();
                let duplicates = 0;
                for (const id of ids) {
                    if (seen.has(id)) duplicates++;
                    seen.add(id);
                }
                pass.rows = ids.length;
                pass.duplicates = duplicates;
                pass.missing = reference.filter((id) => !seen.has(id)).length;
                pass.extra = [...seen].filter((id) => !refSet.has(id)).length;
                const order = ids.join(",");
                if (firstOrder[variant] === undefined) {
                    firstOrder[variant] = order;
                    pass.sameOrderAsFirstPass = "first pass";
                } else {
                    pass.sameOrderAsFirstPass = order === firstOrder[variant];
                }
                pass.sameOrderAsReference = order === reference.join(",");
            } catch (e) {
                pass.error = `THROWS: ${e.name}: ${e.message}`;
            }
            pass.ms = Date.now() - passStart;
            pass.units = unitsBefore - script.getRemainingUsage();
            passes.push(pass);
        }
        result.passes = passes;

        const ran = passes.filter((p) => p.rows !== undefined);
        result.summary = {
            passesRun: ran.length,
            passesWithDuplicates: ran.filter((p) => p.duplicates > 0).length,
            passesWithMissing: ran.filter((p) => p.missing > 0).length,
            reproduced: ran.some((p) => p.duplicates > 0 || p.missing > 0),
        };
        result.ms = Date.now() - started;
        return result;
    },
}));
```

## Results

```json
{
    "ms": 3848,
    "pageSize": 10,
    "passes": [
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 516,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": "first pass",
            "sameOrderAsReference": false,
            "units": 10,
            "variant": "noOrderBy"
        },
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 407,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": "first pass",
            "sameOrderAsReference": false,
            "units": 10,
            "variant": "nonUniqueOrderBy"
        },
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 375,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": "first pass",
            "sameOrderAsReference": true,
            "units": 10,
            "variant": "uniqueOrderBy"
        },
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 373,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": "first pass",
            "sameOrderAsReference": true,
            "units": 10,
            "variant": "distinctNoOrderBy"
        },
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 282,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": true,
            "sameOrderAsReference": false,
            "units": 10,
            "variant": "noOrderBy"
        },
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 285,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": true,
            "sameOrderAsReference": false,
            "units": 10,
            "variant": "nonUniqueOrderBy"
        },
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 289,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": true,
            "sameOrderAsReference": false,
            "units": 10,
            "variant": "noOrderBy"
        },
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 296,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": true,
            "sameOrderAsReference": true,
            "units": 10,
            "variant": "distinctNoOrderBy"
        },
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 270,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": true,
            "sameOrderAsReference": true,
            "units": 10,
            "variant": "uniqueOrderBy"
        },
        {
            "count": 150,
            "duplicates": 0,
            "extra": 0,
            "missing": 0,
            "ms": 267,
            "pages": 15,
            "rows": 150,
            "sameOrderAsFirstPass": true,
            "sameOrderAsReference": false,
            "units": 10,
            "variant": "nonUniqueOrderBy"
        }
    ],
    "referenceCapped": true,
    "referenceRows": 150,
    "summary": {
        "passesRun": 10,
        "passesWithDuplicates": 0,
        "passesWithMissing": 0,
        "reproduced": false
    }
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
        "after": 4890,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Not reproduced. In 10 passes over the same 150 customers, 10 rows a page (15 pages a pass), no variant returned a duplicate, a missing or an extra row: not the query with no `ORDER BY`, not `DISTINCT` with no `ORDER BY`, not the non-unique `ORDER BY` (`isinactive`, every row tied). Each variant also kept the same order between its passes. The order itself differed: with no `ORDER BY` and with the non-unique one, the rows did not come back in id order (`sameOrderAsReference` false in every pass), while `DISTINCT` and the unique `ORDER BY id` did. So the database's order for an unsorted or tied query is not the id order, but it was stable here.

This does not disprove Oracle's claim. Oracle says duplicates or missing rows can happen, not that they always do: each page is a separate query, and an order the database does not guarantee can change between them, for example when rows are added or changed during paging, under other load, or with a different plan for a larger table. A quiet sandbox with 150 rows that nothing changed during the run is the easy case. The run shows only that the problem is not immediate or deterministic.

## Decision

`requireOrderByForPagedSuiteQL` stays `error`, at the same level and in the same presets: its claim is still Oracle's, marked "not reproduced" in its source comment and in the README rather than verified. A guaranteed order is the only way to be sure pages do not overlap, and the rule asks for no more than Oracle does. `verification/awaiting-first-run.txt` no longer lists the probe.
