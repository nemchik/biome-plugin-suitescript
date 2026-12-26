# SuiteQL row limits, `WITH` and alias case

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16; `OFFSET` checked again and its explanation corrected 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner), and for `OFFSET` also read-only queries by an agent through the NetSuite AI connector
- **Script type:** RESTlet
- **Probe:** [verification/probes/suiteql-syntax.js](../../../verification/probes/suiteql-syntax.js)
- **Contradictions settled:** C-042
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * Which SuiteQL row-limiting, `WITH` and alias forms run? The AI connector
 * skill says no `WITH`/CTE and no `OFFSET`/`FETCH` (use `ROWNUM`); the SAFE
 * quick reference (pitfall 37) says SuiteQL returns every alias in lower
 * case. A rule for `LIMIT`, `WITH` or a mixed-case `AS` is built only where
 * this shows a failure (spec #192, user story 82). Every query reads `DUAL`,
 * so it needs no permission and returns no account data. Each value is the
 * mapped rows, so the alias case is visible in the keys.
 *
 * No rule or contradiction yet: #234 builds the rules from it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
 */
define(["N/query"], (query) => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        t("engine", () => ({
            graal: typeof Graal,
            guess:
                typeof Object.prototype.toSource === "function"
                    ? "2.0"
                    : typeof Promise === "function"
                      ? "2.1"
                      : "unknown",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        }));
        const rows = (sql) =>
            query.runSuiteQL({ query: sql }).asMappedResults();
        const three =
            "SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL";
        const queries = {
            "AS camelCase": "SELECT 1 AS myValue FROM DUAL",
            "AS lower case (control)": "SELECT 1 AS myvalue FROM DUAL",
            "AS quoted camelCase": 'SELECT 1 AS "myValue" FROM DUAL',
            "AS upper case": "SELECT 1 AS MYVALUE FROM DUAL",
            "FETCH FIRST 2 ROWS ONLY": `SELECT n FROM (${three}) FETCH FIRST 2 ROWS ONLY`,
            "LIMIT 2": `SELECT n FROM (${three}) LIMIT 2`,
            "OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY": `SELECT n FROM (${three}) ORDER BY n OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY`,
            "ROWNUM <= 2": `SELECT n FROM (${three}) WHERE ROWNUM <= 2`,
            "subquery instead of WITH (control)":
                "SELECT n FROM (SELECT 1 AS n FROM DUAL) x",
            "TOP 2": `SELECT TOP 2 n FROM (${three})`,
            "WITH (CTE)": "WITH x AS (SELECT 1 AS n FROM DUAL) SELECT n FROM x",
            "WITH, two CTEs":
                "WITH x AS (SELECT 1 AS n FROM DUAL), y AS (SELECT n + 1 AS m FROM x) SELECT m FROM y",
        };
        for (const key of Object.keys(queries)) {
            t(key, () => rows(queries[key]));
        }
        t("runSuiteQLPaged pageSize 5, first page", () => {
            const paged = query.runSuiteQLPaged({
                pageSize: 5,
                query: `SELECT n FROM (${three}) ORDER BY n`,
            });
            return { count: paged.count, pages: paged.pageRanges.length };
        });
        return result;
    },
}));
```

### `OFFSET` through the AI connector

Not a runner probe. Each query was run with the connector's `ns_runCustomSuiteQL` tool.

```sql
SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n;
SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY;
SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n DESC OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY;
SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n OFFSET 2 ROWS;
```

## Results

```json
{
    "AS camelCase": [
        {
            "myvalue": 1
        }
    ],
    "AS lower case (control)": [
        {
            "myvalue": 1
        }
    ],
    "AS quoted camelCase": [
        {
            "myvalue": 1
        }
    ],
    "AS upper case": [
        {
            "myvalue": 1
        }
    ],
    "FETCH FIRST 2 ROWS ONLY": [
        {
            "n": 1
        },
        {
            "n": 2
        }
    ],
    "LIMIT 2": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) LIMIT 2]: syntax error, state:961(10102) near: 2(1,115, token code:0)",
    "OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY": [
        {
            "n": 1
        }
    ],
    "ROWNUM <= 2": [
        {
            "n": 1
        },
        {
            "n": 2
        }
    ],
    "TOP 2": [
        {
            "n": 1
        },
        {
            "n": 2
        }
    ],
    "WITH (CTE)": [
        {
            "n": 1
        }
    ],
    "WITH, two CTEs": [
        {
            "m": 2
        }
    ],
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "runSuiteQLPaged pageSize 5, first page": {
        "count": 3,
        "pages": 1
    },
    "subquery instead of WITH (control)": [
        {
            "n": 1
        }
    ]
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

### `OFFSET` through the AI connector (2026-12-25)

| Query ends with                                        | If `OFFSET` worked | Returned |
| ------------------------------------------------------ | ------------------ | -------- |
| `ORDER BY n` (control)                                 | 1, 2, 3            | 1, 2, 3  |
| `ORDER BY n OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY`      | 2                  | 1        |
| `ORDER BY n DESC OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY` | 2                  | 3        |
| `ORDER BY n OFFSET 2 ROWS`                             | 3                  | 1, 2, 3  |

More checks through the connector the same day, over literal rows, as recorded in [#400](https://github.com/nemchik/biome-plugin-suitescript/issues/400), which gives these clauses and not the full queries:

| Query                                                                                      | Returned                               |
| ------------------------------------------------------------------------------------------ | -------------------------------------- |
| `OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY`, also in lower case, in a subquery and after a join | rows 1, 2: ignored                     |
| `OFFSET 7 ROWS FETCH NEXT 1 ROWS ONLY` on 3 rows                                           | row 1, not an empty page               |
| `OFFSET 0 ROWS FETCH NEXT 2 ROWS ONLY`                                                     | rows 1, 2: correct, nothing is skipped |
| `OFFSET 2` without `ROWS`                                                                  | parse error                            |
| Nested `ROWNUM`, columns named at each level                                               | rows 3, 4: pages correctly             |

## Explanation

- `LIMIT 2` fails to parse: `SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [...] syntax error`. The SAFE guide's SuiteQL syntax reminders (`references/appendices/appendix-perf-queries.md`) are right: "not `LIMIT`".
- `TOP 2`, `FETCH FIRST 2 ROWS ONLY` and `ROWNUM <= 2` run and limit the rows. The SAFE guide's "Use `FETCH FIRST N ROWS ONLY`" is right, and the AI connector skill's "No OFFSET/FETCH" is wrong about `FETCH` (C-042). `FETCH FIRST` is ignored, without an error, directly after a `UNION`, `UNION ALL`, `INTERSECT` or `MINUS`: put the set in a subquery and the clause outside it. This page's `FETCH` query has its `UNION ALL` in a subquery; [suiteql-fetch-union](suiteql-fetch-union.md) tested the rest.
- A literal `OFFSET` runs but is ignored, without an error. In the probe, `ORDER BY n OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY` returned `1`, not `2`. The connector gave the same result, and its descending query returned `3`, so the order is applied and only the offset is not. So a script that pages with a literal `OFFSET` would read the first rows again on every page (inferred from these queries). On this page `N/query` ran only the `OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY` form. Later probes ran more: a bound offset (`OFFSET ? ROWS`) fails to parse ([suiteql-offset-params](suiteql-offset-params.md)), and a literal one is ignored in a subquery and in `runSuiteQLPaged` too ([suiteql-offset-paged](suiteql-offset-paged.md)). Nested `ROWNUM` paging works ([suiteql-rownum-paging](suiteql-rownum-paging.md)). The AI connector skill is right to avoid it, and the SAFE guide's pitfall 46 ("SuiteQL with OFFSET") is wrong. Until 2026-12-25 this page said the row was `1` because the query had no `ORDER BY`; it has one.
- A `WITH` CTE and two CTEs run. The SAFE guide ("No CTEs: `WITH` clauses are not supported") and the AI connector skill ("No WITH/CTE") are both wrong here.
- Column aliases come back in lower case whatever the case or quoting: `myValue`, `MYVALUE` and `"myValue"` all give the key `myvalue`. That is what the SAFE quick reference (pitfall 37) says. The query runs; only a read of `row.myValue` afterwards misses.
- `runSuiteQLPaged` with `pageSize` 5 over three rows gave a count of 3 on one page.

## Decision

Spec #192 (user story 82) builds a SuiteQL rule only where the probe shows the query fails. Only `LIMIT` fails, so `noSuiteQLLimit` is new: `error`, in `recommended`, for a literal query (inline or in a same-file `const`). `WITH` and mixed-case `AS` aliases run, so neither gets a rule. C-042 is added and verified.

Corrected on 2026-12-25: a literal `OFFSET` also runs, but it is ignored, so it does not page. `noSuiteQLOffset` reports it: `error`, in `recommended` ([#400](https://github.com/nemchik/biome-plugin-suitescript/issues/400)).
