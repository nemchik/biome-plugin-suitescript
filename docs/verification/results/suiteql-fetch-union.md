# SuiteQL `FETCH FIRST` after `UNION`, `UNION ALL`, `INTERSECT` and `MINUS`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/suiteql-fetch-union.js](../../../verification/probes/suiteql-fetch-union.js)
- **Contradictions settled:** C-042 (extends [suiteql-syntax](suiteql-syntax.md))
- **Issue:** [#403](https://github.com/nemchik/biome-plugin-suitescript/issues/403)

## Test

```js
/**
 * Does `FETCH FIRST n ROWS ONLY` limit the rows of a top-level `UNION ALL`,
 * `UNION`, `INTERSECT` or `MINUS`, or only when the set is wrapped in a subquery
 * and FETCH stands outside it? `noSuiteQLLimit` suggests `FETCH FIRST` in place
 * of `LIMIT`. Through the AI connector FETCH was ignored after each top-level
 * set, after one in parentheses and inside the subquery; it was never run
 * through `N/query`.
 *
 * Two branches of four literal rows each from DUAL, so it needs no permission
 * and returns no account data. Each case asks for one row, and the number of
 * rows says what was limited: one for the whole set, every row when the clause
 * was ignored, and `lastOnly` when it bound to the last branch, whose first row
 * (6) is chosen so that the three counts differ. Controls: each set with no
 * FETCH, and FETCH on one branch alone. The ROWNUM cases are the other ways to
 * limit: in the last branch only, and around a sorted subquery, where the row
 * must also be the highest one.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noSuiteQLLimit
 */
define(["N/query"], (query) => ({
    run() {
        const branch = (numbers) =>
            `SELECT n FROM (${numbers.map((n) => `SELECT ${n} AS n FROM DUAL`).join(" UNION ALL ")})`;
        const FIRST = branch([1, 2, 3, 4]);
        const LAST = branch([6, 5, 4, 3]);
        const FETCH = "FETCH FIRST 1 ROWS ONLY";
        /** Each set, its rows, and its rows if only the last branch gave one, the 6. */
        const SETS = [
            { all: 8, lastOnly: 5, set: "UNION ALL" },
            { all: 6, lastOnly: 5, set: "UNION" },
            { all: 2, lastOnly: 0, set: "INTERSECT" },
            { all: 2, lastOnly: 4, set: "MINUS" },
        ];
        const result = {};
        const ask = (key, sql, { all, lastOnly }) => {
            try {
                const rows = query
                    .runSuiteQL({ query: sql })
                    .asMappedResults()
                    .map((row) => Number(row.n));
                let reading = "neither";
                if (rows.length === 1) reading = "limited the whole";
                else if (rows.length === all) reading = "not limited";
                else if (rows.length === lastOnly) {
                    reading = "limited the last branch only";
                }
                result[key] = { count: rows.length, reading, rows };
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };

        ask("control: one branch, FETCH", `${FIRST} ${FETCH}`, { all: 4 });
        for (const counts of SETS) {
            const { set } = counts;
            const both = `${FIRST} ${set} ${LAST}`;
            ask(`control: ${set}, no FETCH`, both, counts);
            ask(`${set}, FETCH`, `${both} ${FETCH}`, counts);
            ask(
                `${set} in a subquery, FETCH outside`,
                `SELECT n FROM (${both}) ${FETCH}`,
                counts,
            );
            if (!set.startsWith("UNION")) continue;
            ask(
                `${set}, ORDER BY n, FETCH`,
                `${both} ORDER BY n ${FETCH}`,
                counts,
            );
            ask(
                `${set}, ORDER BY 1, FETCH`,
                `${both} ORDER BY 1 ${FETCH}`,
                counts,
            );
            ask(`${set}, FETCH NEXT`, `${both} FETCH NEXT 1 ROWS ONLY`, counts);
            ask(`${set} in parentheses, FETCH`, `(${both}) ${FETCH}`, counts);
            ask(
                `${set} in a subquery, FETCH inside`,
                `SELECT n FROM (${both} ${FETCH})`,
                counts,
            );
            ask(
                `${set} in a subquery, ORDER BY n and FETCH outside`,
                `SELECT n FROM (${both}) ORDER BY n ${FETCH}`,
                counts,
            );
            const sorted = `${set} sorted in a subquery, ROWNUM <= 1 outside`;
            ask(
                sorted,
                `SELECT n FROM (${both} ORDER BY n DESC) WHERE ROWNUM <= 1`,
                counts,
            );
            if (result[sorted].rows) {
                result[sorted].isTheHighest = result[sorted].rows[0] === 6;
            }
        }
        ask(
            "UNION ALL, ROWNUM <= 1 in the last branch",
            `${FIRST} UNION ALL ${LAST} WHERE ROWNUM <= 1`,
            SETS[0],
        );
        return result;
    },
}));
```

## Results

```json
{
    "INTERSECT in a subquery, FETCH outside": {
        "count": 1,
        "reading": "limited the whole",
        "rows": [3]
    },
    "INTERSECT, FETCH": {
        "count": 2,
        "reading": "not limited",
        "rows": [3, 4]
    },
    "MINUS in a subquery, FETCH outside": {
        "count": 1,
        "reading": "limited the whole",
        "rows": [1]
    },
    "MINUS, FETCH": {
        "count": 2,
        "reading": "not limited",
        "rows": [1, 2]
    },
    "UNION ALL in a subquery, FETCH inside": {
        "count": 8,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 6, 5, 4, 3]
    },
    "UNION ALL in a subquery, FETCH outside": {
        "count": 1,
        "reading": "limited the whole",
        "rows": [1]
    },
    "UNION ALL in a subquery, ORDER BY n and FETCH outside": {
        "count": 1,
        "reading": "limited the whole",
        "rows": [1]
    },
    "UNION ALL in parentheses, FETCH": {
        "count": 8,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 6, 5, 4, 3]
    },
    "UNION ALL sorted in a subquery, ROWNUM <= 1 outside": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Unknown identifier 'n'. Available identifiers are: {}",
    "UNION ALL, FETCH": {
        "count": 8,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 6, 5, 4, 3]
    },
    "UNION ALL, FETCH NEXT": {
        "count": 8,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 6, 5, 4, 3]
    },
    "UNION ALL, ORDER BY 1, FETCH": {
        "count": 8,
        "reading": "not limited",
        "rows": [1, 2, 3, 3, 4, 4, 5, 6]
    },
    "UNION ALL, ORDER BY n, FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) UNION ALL SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n FETCH FIRST 1 ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,306, token code:0)",
    "UNION ALL, ROWNUM <= 1 in the last branch": {
        "count": 5,
        "reading": "limited the last branch only",
        "rows": [1, 2, 3, 4, 6]
    },
    "UNION in a subquery, FETCH inside": {
        "count": 6,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 5, 6]
    },
    "UNION in a subquery, FETCH outside": {
        "count": 1,
        "reading": "limited the whole",
        "rows": [1]
    },
    "UNION in a subquery, ORDER BY n and FETCH outside": {
        "count": 1,
        "reading": "limited the whole",
        "rows": [1]
    },
    "UNION in parentheses, FETCH": {
        "count": 6,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 5, 6]
    },
    "UNION sorted in a subquery, ROWNUM <= 1 outside": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Unknown identifier 'n'. Available identifiers are: {}",
    "UNION, FETCH": {
        "count": 6,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 5, 6]
    },
    "UNION, FETCH NEXT": {
        "count": 6,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 5, 6]
    },
    "UNION, ORDER BY 1, FETCH": {
        "count": 6,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 5, 6]
    },
    "UNION, ORDER BY n, FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) UNION SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n FETCH FIRST 1 ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,302, token code:0)",
    "control: INTERSECT, no FETCH": {
        "count": 2,
        "reading": "not limited",
        "rows": [3, 4]
    },
    "control: MINUS, no FETCH": {
        "count": 2,
        "reading": "not limited",
        "rows": [1, 2]
    },
    "control: UNION ALL, no FETCH": {
        "count": 8,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 6, 5, 4, 3]
    },
    "control: UNION, no FETCH": {
        "count": 6,
        "reading": "not limited",
        "rows": [1, 2, 3, 4, 5, 6]
    },
    "control: one branch, FETCH": {
        "count": 1,
        "reading": "limited the whole",
        "rows": [1]
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4720,
        "before": 5000
    }
}
```

## Explanation

**`FETCH FIRST 1 ROWS ONLY` is ignored, without an error, when it directly follows a set operator's query.** After a top-level `UNION ALL`, `UNION`, `INTERSECT` or `MINUS` every row came back, the same rows as with no `FETCH`. For `UNION ALL` and `UNION` it is also ignored as `FETCH NEXT`, after `ORDER BY 1`, after the set in parentheses, and inside a subquery that holds the set. (Parentheses and the inner form were not run for `INTERSECT` and `MINUS` here. [suiteql-fetch-union-more](suiteql-fetch-union-more.md) ran them later, with more forms: ignored too.)

**It works outside a subquery:** `SELECT n FROM (<the set>) FETCH FIRST 1 ROWS ONLY` gave one row for all four operators, and for the two unions also with `ORDER BY n` before the `FETCH`. On a query with no set operator it works as [suiteql-syntax](suiteql-syntax.md) says.

**`ORDER BY n` directly after these unions fails.** With `FETCH` it is a syntax error near `FETCH`; without, inside the sorted subquery, it is `Unknown identifier 'n'`. An agent ran the same shape through the NetSuite AI connector on the same day and it failed the same two ways, so the cause is the query's shape and not `N/query`. The branches here select from subqueries. With branches of the form `SELECT 1 AS n FROM DUAL` the connector accepted `ORDER BY n` (#403 has that query: `FETCH` was ignored after it too). `ORDER BY 1` is accepted here.

**`ROWNUM`:** `WHERE ROWNUM <= 1` at the end of a `UNION ALL` belongs to the last branch and limits only that one. `ROWNUM` around a sorted union was not shown either way, because its `ORDER BY n` failed; `ROWNUM` around an unsorted `UNION ALL` limits the rows: [suiteql-syntax](suiteql-syntax.md) ran `ROWNUM <= 2` outside one through `N/query`, and the connector agreed (#403).

It ran in a RESTlet over literal rows from `DUAL`.

## Decision

C-042 and [suiteql-syntax](suiteql-syntax.md) now say where `FETCH FIRST` is ignored. `noSuiteQLLimit` suggests `FETCH FIRST` in place of `LIMIT`; its message for a query with a set operator is #403, and nothing here contradicts the wording proposed there (put the set in a subquery first). `noSuiteQLFetchAfterUnion` ([#404](https://github.com/nemchik/biome-plugin-suitescript/issues/404)) reports the ignored `FETCH`: `error`, in `recommended`. It leaves `INTERSECT` and `MINUS` alone in parentheses, in a subquery with the `FETCH` and with an `ORDER BY`, which were not run for them here.
