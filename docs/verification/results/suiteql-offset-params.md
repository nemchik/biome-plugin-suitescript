# SuiteQL `OFFSET` in `query.runSuiteQL`: bound, and in a subquery

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/suiteql-offset-params.js](../../../verification/probes/suiteql-offset-params.js)
- **Contradictions settled:** C-042 (extends [suiteql-syntax](suiteql-syntax.md))
- **Issue:** [#400](https://github.com/nemchik/biome-plugin-suitescript/issues/400)

## Test

```js
/**
 * Does `query.runSuiteQL` skip rows for `OFFSET ? ROWS` with a bound value, or
 * for an `OFFSET` in a subquery? suiteql-syntax showed a literal `OFFSET` runs
 * and is ignored; a bound one was never run (#400), and the subquery form was
 * only seen through the AI connector.
 *
 * Every query reads five literal rows from DUAL, sorted, so it needs no
 * permission and returns no account data. Each case gives the rows and a
 * reading: "applied" when they are the rows a working OFFSET leaves, "ignored"
 * when they are the rows without it, "same either way" for an offset of 0.
 * Controls: no OFFSET, a literal one, and a bound `WHERE n > ?`, which shows
 * that `params` are bound at all.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-042
 */
define(["N/query"], (query) => ({
    run() {
        const ROWS = [1, 2, 3, 4, 5];
        const FIVE = `(${ROWS.map((n) => `SELECT ${n} AS n FROM DUAL`).join(" UNION ALL ")})`;
        const SORTED = `SELECT n FROM ${FIVE} ORDER BY n`;
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const result = {};
        /** Runs one query; `skip` and `take` are what the clause asks for. */
        const ask = (key, sql, params, skip, take = ROWS.length) => {
            const applied = ROWS.slice(skip, skip + take);
            const ignored = ROWS.slice(0, take);
            try {
                const options = { query: sql };
                if (params) options.params = params;
                const rows = query
                    .runSuiteQL(options)
                    .asMappedResults()
                    .map((row) => Number(row.n));
                let reading = "neither";
                if (same(rows, applied)) {
                    reading = same(applied, ignored)
                        ? "same either way"
                        : "applied";
                } else if (same(rows, ignored)) {
                    reading = "ignored";
                }
                result[key] = { reading, rows };
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };

        ask("control: no OFFSET", SORTED, undefined, 0);
        ask(
            "control: WHERE n > ?, params [2]",
            `SELECT n FROM ${FIVE} WHERE n > ? ORDER BY n`,
            [2],
            2,
        );
        ask("control: OFFSET 2 ROWS", `${SORTED} OFFSET 2 ROWS`, undefined, 2);
        ask(
            "control: OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY",
            `${SORTED} OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY`,
            undefined,
            2,
            2,
        );

        // 7 is past the last row: a working OFFSET leaves none.
        for (const skip of [0, 2, 7]) {
            ask(
                `OFFSET ? ROWS, params [${skip}]`,
                `${SORTED} OFFSET ? ROWS`,
                [skip],
                skip,
            );
            ask(
                `OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY, params [${skip}]`,
                `${SORTED} OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY`,
                [skip],
                skip,
                2,
            );
        }
        ask(
            "OFFSET ? ROWS FETCH NEXT ? ROWS ONLY, params [2, 2]",
            `${SORTED} OFFSET ? ROWS FETCH NEXT ? ROWS ONLY`,
            [2, 2],
            2,
            2,
        );

        const inner = (clause) =>
            `SELECT n FROM (${SORTED} ${clause}) ORDER BY n`;
        ask("subquery: OFFSET 2 ROWS", inner("OFFSET 2 ROWS"), undefined, 2);
        ask(
            "subquery: OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY",
            inner("OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY"),
            undefined,
            2,
            2,
        );
        ask(
            "subquery: OFFSET ? ROWS, params [2]",
            inner("OFFSET ? ROWS"),
            [2],
            2,
        );
        ask(
            "subquery: OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY, params [2]",
            inner("OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY"),
            [2],
            2,
            2,
        );
        return result;
    },
}));
```

## Results

```json
{
    "OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY, params [0]": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY]: syntax error, state:904(10102) near: OFFSET(1,188, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)\nsyntax error, state:0(10102) near: FETCH(1,202, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)",
    "OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY, params [2]": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY]: syntax error, state:904(10102) near: OFFSET(1,188, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)\nsyntax error, state:0(10102) near: FETCH(1,202, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)",
    "OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY, params [7]": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY]: syntax error, state:904(10102) near: OFFSET(1,188, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)\nsyntax error, state:0(10102) near: FETCH(1,202, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)",
    "OFFSET ? ROWS FETCH NEXT ? ROWS ONLY, params [2, 2]": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS FETCH NEXT ? ROWS ONLY]: syntax error, state:904(10102) near: OFFSET(1,188, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)\nsyntax error, state:0(10102) near: FETCH(1,202, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)",
    "OFFSET ? ROWS, params [0]": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS]: syntax error, state:904(10102) near: OFFSET(1,188, token code:0)",
    "OFFSET ? ROWS, params [2]": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS]: syntax error, state:904(10102) near: OFFSET(1,188, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)",
    "OFFSET ? ROWS, params [7]": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS]: syntax error, state:904(10102) near: OFFSET(1,188, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)",
    "control: OFFSET 2 ROWS": {
        "reading": "ignored",
        "rows": [1, 2, 3, 4, 5]
    },
    "control: OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY": {
        "reading": "ignored",
        "rows": [1, 2]
    },
    "control: WHERE n > ?, params [2]": {
        "reading": "applied",
        "rows": [3, 4, 5]
    },
    "control: no OFFSET": {
        "reading": "same either way",
        "rows": [1, 2, 3, 4, 5]
    },
    "subquery: OFFSET 2 ROWS": {
        "reading": "ignored",
        "rows": [1, 2, 3, 4, 5]
    },
    "subquery: OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY": {
        "reading": "ignored",
        "rows": [1, 2]
    },
    "subquery: OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY, params [2]": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY) ORDER BY n]: syntax error, state:904(10102) near: OFFSET(1,203, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)\nsyntax error, state:0(10102) near: FETCH(1,217, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)",
    "subquery: OFFSET ? ROWS, params [2]": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL) ORDER BY n OFFSET ? ROWS) ORDER BY n]: syntax error, state:904(10102) near: OFFSET(1,203, token code:0)\nno_root_node(-1000) near: no root node(0,0, token code:0)"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4850,
        "before": 5000
    }
}
```

## Explanation

- **A bound `OFFSET ? ROWS` does not parse.** Every form failed with `Failed to parse SQL ... syntax error ... near: OFFSET`: with 0, 2 and 7, with and without `FETCH NEXT`, with `FETCH NEXT ?`, and in a subquery. The control `WHERE n > ?` shows that `params` are bound.
- **A literal `OFFSET 2 ROWS` is ignored,** at the end of the query and in a subquery, with and without `FETCH NEXT 2 ROWS ONLY`. No error is given, and the `FETCH NEXT` beside it does limit the rows, so the result is the first two rows rather than the third and fourth.

So no tested form of `OFFSET` skips a row. The two failures differ: the bound form stops the script, and the literal one returns the wrong rows silently. The AI connector skill is right to avoid `OFFSET`, and the SAFE guide's pitfall 46 ("SuiteQL with OFFSET") is wrong for both forms.

A literal offset past the last row was not run here; [suiteql-offset-paged](suiteql-offset-paged.md) has one, also ignored. `FETCH NEXT ?` was run only after `OFFSET ?`, so this does not say whether a bound `FETCH` works. It ran in a RESTlet over literal rows from `DUAL`.

## Decision

C-042 and [suiteql-syntax](suiteql-syntax.md) now say that a bound offset fails to parse. `noSuiteQLOffset` (#400) reports a literal `OFFSET`, and one with an interpolated or concatenated value, which is a literal when NetSuite reads it. It does not report the bound form, which is not ignored: the script stops with an error. [suiteql-rownum-paging](suiteql-rownum-paging.md) shows a way to page that works.
