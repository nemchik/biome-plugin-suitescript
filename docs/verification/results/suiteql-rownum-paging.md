# Paging SuiteQL with a nested `ROWNUM` subquery

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/suiteql-rownum-paging.js](../../../verification/probes/suiteql-rownum-paging.js)
- **Contradictions settled:** C-042 (extends [suiteql-syntax](suiteql-syntax.md))
- **Issue:** [#400](https://github.com/nemchik/biome-plugin-suitescript/issues/400)

## Test

```js
/**
 * Does nested `ROWNUM` paging return the right page through `N/query`, with
 * literal bounds and with `params`? It is what `noSuiteQLOffset` (#400) would
 * suggest beside `runSuiteQLPaged`, and it was only seen through the AI
 * connector, with literals.
 *
 * Every query reads five literal rows from DUAL, so it needs no permission and
 * returns no account data. `asExpected` compares the rows with the page asked
 * for. "walk" pages with params until a page is empty, which a loop over the
 * pages needs in order to stop. Controls: no paging, and a plain
 * `ROWNUM > 2`, which SQL never satisfies. The last two cases take `x.*` from
 * the inner query: an outer named column over it failed through the connector.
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
        const DESCENDING = `${SORTED} DESC`;
        /** The rows after `from` up to `to`, with columns named at each level. */
        const page = (sorted, to, from) =>
            `SELECT n FROM (SELECT x.n AS n, ROWNUM AS rn FROM (${sorted}) x WHERE ROWNUM <= ${to}) WHERE rn > ${from}`;
        const read = (sql, params) => {
            const options = { query: sql };
            if (params) options.params = params;
            return query
                .runSuiteQL(options)
                .asMappedResults()
                .map((row) => Number(row.n));
        };
        const result = {};
        const ask = (key, sql, params, expected) => {
            try {
                const rows = read(sql, params);
                result[key] = {
                    asExpected:
                        JSON.stringify(rows) === JSON.stringify(expected),
                    rows,
                };
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };

        ask("control: no paging", SORTED, undefined, ROWS);
        ask(
            "control: a plain ROWNUM > 2",
            `SELECT n FROM ${FIVE} WHERE ROWNUM > 2`,
            undefined,
            [],
        );
        ask("literals, rows 3 and 4", page(SORTED, 4, 2), undefined, [3, 4]);
        ask(
            "literals, descending, rows 3 and 4",
            page(DESCENDING, 4, 2),
            undefined,
            [3, 2],
        );
        ask("params [4, 2]", page(SORTED, "?", "?"), [4, 2], [3, 4]);
        ask(
            "params [4, 2], descending",
            page(DESCENDING, "?", "?"),
            [4, 2],
            [3, 2],
        );
        ask(
            "rn BETWEEN ? AND ?, params [3, 4]",
            `SELECT n FROM (SELECT x.n AS n, ROWNUM AS rn FROM (${SORTED}) x) WHERE rn BETWEEN ? AND ?`,
            [3, 4],
            [3, 4],
        );

        const walk = { pages: [] };
        try {
            for (let from = 0; from <= 10; from += 2) {
                const rows = read(page(SORTED, "?", "?"), [from + 2, from]);
                walk.pages.push(rows);
                if (rows.length === 0) break;
            }
            walk.asExpected =
                JSON.stringify(walk.pages) ===
                JSON.stringify([[1, 2], [3, 4], [5], []]);
        } catch (e) {
            walk.error = `THROWS: ${e.name}: ${e.message}`;
        }
        result["walk, two rows a page, with params"] = walk;

        const star = `SELECT x.*, ROWNUM AS rn FROM (${SORTED}) x WHERE ROWNUM <= 4`;
        ask(
            "inner x.*, outer named column",
            `SELECT n FROM (${star}) WHERE rn > 2`,
            undefined,
            [3, 4],
        );
        ask(
            "inner x.*, outer *",
            `SELECT * FROM (${star}) WHERE rn > 2`,
            undefined,
            [3, 4],
        );
        return result;
    },
}));
```

## Results

```json
{
    "control: a plain ROWNUM > 2": {
        "asExpected": true,
        "rows": []
    },
    "control: no paging": {
        "asExpected": true,
        "rows": [1, 2, 3, 4, 5]
    },
    "inner x.*, outer *": {
        "asExpected": true,
        "rows": [3, 4]
    },
    "inner x.*, outer named column": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Unknown identifier 'n'. Available identifiers are: {=SELECT [2x] FROM [1x] WHERE}",
    "literals, descending, rows 3 and 4": {
        "asExpected": true,
        "rows": [3, 2]
    },
    "literals, rows 3 and 4": {
        "asExpected": true,
        "rows": [3, 4]
    },
    "params [4, 2]": {
        "asExpected": true,
        "rows": [3, 4]
    },
    "params [4, 2], descending": {
        "asExpected": true,
        "rows": [3, 2]
    },
    "rn BETWEEN ? AND ?, params [3, 4]": {
        "asExpected": true,
        "rows": [3, 4]
    },
    "walk, two rows a page, with params": {
        "asExpected": true,
        "pages": [[1, 2], [3, 4], [5], []]
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4870,
        "before": 5000
    }
}
```

## Explanation

Nested `ROWNUM` paging works through `N/query`. With the sorted query innermost, `ROWNUM <= <last>` around it and `rn > <first - 1>` outside, rows 3 and 4 came back with literal bounds and with `params`, ascending and descending. `rn BETWEEN ? AND ?` works too. A loop that asks for two rows at a time read `[1, 2]`, `[3, 4]`, `[5]` and then an empty page, so it can stop there.

Two limits:

- **Name the columns at each level.** With `x.*` in the inner query, an outer named column fails with `Unknown identifier 'n'`; an outer `*` works.
- **`ROWNUM > 2` alone returns no rows,** as in any Oracle database, which is why the row number has to be taken in a subquery.

The AI connector skill's "use ROWNUM pagination" is right. It ran in a RESTlet over five literal rows from `DUAL`; its speed on a large table was not measured.

## Decision

A message about `OFFSET` may suggest nested `ROWNUM` paging (#400), with the columns named at each level. C-042 cites this page. No rule changes here.
