# SuiteQL row limits, `WITH` and alias case

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/suiteql-syntax.js](../../../verification/probes/suiteql-syntax.js)
- **Contradictions settled:** none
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

## Explanation

- `LIMIT 2` fails to parse: `SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [...] syntax error`. The SAFE guide's SuiteQL syntax reminders (`references/appendices/appendix-perf-queries.md`) are right: "not `LIMIT`".
- `TOP 2`, `FETCH FIRST 2 ROWS ONLY`, `OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY` and `ROWNUM <= 2` all run. The AI connector skill's "No OFFSET/FETCH" is wrong, and the SAFE guide's "Use `FETCH FIRST N ROWS ONLY`" is right (C-041). The `OFFSET` row came back as `1` because the query has no `ORDER BY`, so the order is not defined.
- A `WITH` CTE and two CTEs run. The SAFE guide ("No CTEs: `WITH` clauses are not supported") and the AI connector skill ("No WITH/CTE") are both wrong here.
- Column aliases come back in lower case whatever the case or quoting: `myValue`, `MYVALUE` and `"myValue"` all give the key `myvalue`. That is what the SAFE quick reference (pitfall 37) says. The query runs; only a read of `row.myValue` afterwards misses.
- `runSuiteQLPaged` with `pageSize` 5 over three rows gave a count of 3 on one page.

## Decision

Spec #192 (user story 82) builds a SuiteQL rule only where the probe shows the query fails. Only `LIMIT` fails, so `noSuiteQLLimit` is new: `error`, in `recommended`, for a literal query (inline or in a same-file `const`). `WITH` and mixed-case `AS` aliases run, so neither gets a rule. C-041 is added and verified.
