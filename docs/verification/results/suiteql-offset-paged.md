# SuiteQL `OFFSET` in `query.runSuiteQLPaged`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/suiteql-offset-paged.js](../../../verification/probes/suiteql-offset-paged.js)
- **Contradictions settled:** C-042 (extends [suiteql-syntax](suiteql-syntax.md))
- **Issue:** [#400](https://github.com/nemchik/biome-plugin-suitescript/issues/400)

## Test

```js
/**
 * Does `OFFSET` skip rows in `query.runSuiteQLPaged`? `runSuiteQL` ignores a
 * literal one (suiteql-syntax); the paged call builds its own paging around the
 * query, so it could differ, and `runSuiteQLPaged` is the way to page that the
 * SuiteQL rules suggest (#400).
 *
 * Every query reads twelve literal rows from DUAL, sorted, with a page size of
 * 5 (the lowest allowed), so it needs no permission and returns no account
 * data. Each case gives `count`, the number of page ranges, the rows of each
 * page and a reading: "applied" when all the pages together are the rows a
 * working OFFSET leaves, "ignored" when they are the rows without it. A `count`
 * that differs from the rows fetched is reported by `countMatchesRows`.
 * Controls: no clause, and `FETCH FIRST` alone.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-042
 */
define(["N/query"], (query) => ({
    run() {
        const ROWS = Array.from({ length: 12 }, (_, index) => index + 1);
        const TWELVE = `(${ROWS.map((n) => `SELECT ${n} AS n FROM DUAL`).join(" UNION ALL ")})`;
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const result = {};
        /** Pages one query; `skip` and `take` are what the clause asks for. */
        const ask = (clause, params, skip, take = ROWS.length) => {
            const key = `${clause || "control: no clause"}${params ? `, params [${params.join(", ")}]` : ""}`;
            const applied = ROWS.slice(skip, skip + take);
            const ignored = ROWS.slice(0, take);
            const out = {};
            result[key] = out;
            try {
                const options = {
                    pageSize: 5,
                    query: `SELECT n FROM ${TWELVE} ORDER BY n ${clause}`.trim(),
                };
                if (params) options.params = params;
                const paged = query.runSuiteQLPaged(options);
                out.count = paged.count;
                out.pageRanges = paged.pageRanges.length;
                out.pages = [];
                for (let index = 0; index < paged.pageRanges.length; index++) {
                    out.pages.push(
                        paged
                            .fetch({ index })
                            .data.results.map((row) => Number(row.values[0])),
                    );
                }
                const rows = out.pages.flat();
                out.countMatchesRows = out.count === rows.length;
                out.reading = "neither";
                if (same(rows, applied)) {
                    out.reading = same(applied, ignored)
                        ? "same either way"
                        : "applied";
                } else if (same(rows, ignored)) {
                    out.reading = "ignored";
                }
            } catch (e) {
                out.error = `THROWS: ${e.name}: ${e.message}`;
            }
        };

        ask("", undefined, 0);
        ask("FETCH FIRST 7 ROWS ONLY", undefined, 0, 7);
        ask("OFFSET 0 ROWS", undefined, 0);
        ask("OFFSET 3 ROWS", undefined, 3);
        ask("OFFSET 3 ROWS FETCH NEXT 7 ROWS ONLY", undefined, 3, 7);
        ask("OFFSET 20 ROWS", undefined, 20); // Past the last row.
        ask("OFFSET ? ROWS", [0], 0);
        ask("OFFSET ? ROWS", [3], 3);
        ask("OFFSET ? ROWS FETCH NEXT 7 ROWS ONLY", [3], 3, 7);
        return result;
    },
}));
```

## Results

```json
{
    "FETCH FIRST 7 ROWS ONLY": {
        "count": 7,
        "countMatchesRows": true,
        "pageRanges": 2,
        "pages": [[1, 2, 3, 4, 5], [6, 7]],
        "reading": "same either way"
    },
    "OFFSET 0 ROWS": {
        "count": 12,
        "countMatchesRows": true,
        "pageRanges": 3,
        "pages": [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12]],
        "reading": "same either way"
    },
    "OFFSET 20 ROWS": {
        "count": 12,
        "countMatchesRows": true,
        "pageRanges": 3,
        "pages": [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12]],
        "reading": "ignored"
    },
    "OFFSET 3 ROWS": {
        "count": 12,
        "countMatchesRows": true,
        "pageRanges": 3,
        "pages": [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12]],
        "reading": "ignored"
    },
    "OFFSET 3 ROWS FETCH NEXT 7 ROWS ONLY": {
        "count": 7,
        "countMatchesRows": true,
        "pageRanges": 2,
        "pages": [[1, 2, 3, 4, 5], [6, 7]],
        "reading": "ignored"
    },
    "OFFSET ? ROWS FETCH NEXT 7 ROWS ONLY, params [3]": {
        "error": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 6 AS n FROM DUAL UNION ALL SELECT 7 AS n FROM DUAL UNION ALL SELECT 8 AS n FROM DUAL UNION ALL SELECT 9 AS n FROM DUAL UNION ALL SELECT 10 AS n FROM DUAL UNION ALL SELECT 11 AS n FROM DUAL UNION ALL SELECT 12 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS FETCH NEXT 7 ROWS ONLY]: syntax error, state:904(10102) near: OFFSET(1,429, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)\nsyntax error, state:0(10102) near: FETCH(1,443, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)"
    },
    "OFFSET ? ROWS, params [0]": {
        "error": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 6 AS n FROM DUAL UNION ALL SELECT 7 AS n FROM DUAL UNION ALL SELECT 8 AS n FROM DUAL UNION ALL SELECT 9 AS n FROM DUAL UNION ALL SELECT 10 AS n FROM DUAL UNION ALL SELECT 11 AS n FROM DUAL UNION ALL SELECT 12 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS]: syntax error, state:904(10102) near: OFFSET(1,429, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)"
    },
    "OFFSET ? ROWS, params [3]": {
        "error": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 6 AS n FROM DUAL UNION ALL SELECT 7 AS n FROM DUAL UNION ALL SELECT 8 AS n FROM DUAL UNION ALL SELECT 9 AS n FROM DUAL UNION ALL SELECT 10 AS n FROM DUAL UNION ALL SELECT 11 AS n FROM DUAL UNION ALL SELECT 12 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS]: syntax error, state:904(10102) near: OFFSET(1,429, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)"
    },
    "control: no clause": {
        "count": 12,
        "countMatchesRows": true,
        "pageRanges": 3,
        "pages": [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12]],
        "reading": "same either way"
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4910,
        "before": 5000
    }
}
```

## Explanation

`runSuiteQLPaged` treats `OFFSET` as `runSuiteQL` does ([suiteql-offset-params](suiteql-offset-params.md)).

- **A literal `OFFSET` is ignored:** `OFFSET 3 ROWS` gave all 12 rows from the first one, and `OFFSET 20 ROWS`, past the last row, also gave all 12. With `FETCH NEXT 7 ROWS ONLY` it gave rows 1 to 7, not 4 to 10. `count` and the page ranges are those of the query without the offset.
- **A bound `OFFSET ? ROWS` does not parse,** with 0 and with 3: `syntax error ... near: OFFSET`.

Without an `OFFSET`, the paged call returned every row once, in order, and `FETCH FIRST 7 ROWS ONLY` limited `count` and the pages to 7 rows. So `runSuiteQLPaged` is a way to page, and an `OFFSET` in its query does nothing.

It ran in a RESTlet over literal rows from `DUAL`, with a page size of 5.

## Decision

C-042 cites this page. `noSuiteQLOffset` (#400) reports a literal `OFFSET` in `runSuiteQLPaged` too, and suggests `runSuiteQLPaged` without one.
