# SuiteQL `FETCH FIRST` after a set operator: `WITH`, parentheses, `ORDER BY`, paged and other forms

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-26
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/suiteql-fetch-union-more.js](../../../verification/probes/suiteql-fetch-union-more.js)
- **Contradictions settled:** C-042 (more forms)
- **Issue:** [#404](https://github.com/nemchik/biome-plugin-suitescript/issues/404)

## Test

```js
/**
 * Which other forms of a `UNION ALL`, `UNION`, `INTERSECT` or `MINUS` does
 * `FETCH FIRST n ROWS ONLY` limit (#404)? suiteql-fetch-union showed that a FETCH
 * directly after a set is ignored without an error, and that one outside a
 * subquery limits it. This runs the forms it left out:
 *
 * - `INTERSECT` and `MINUS` with `ORDER BY 1`, in parentheses, in a subquery that
 *   holds the FETCH, and with `FETCH NEXT`;
 * - for all four: after a `WITH` clause, each branch or the last one in
 *   parentheses, an `ORDER BY` in the parentheses or the subquery, double
 *   parentheses, a `;` at the end, `ROW`, a bound `FETCH FIRST ?`, lower case,
 *   `runSuiteQLPaged` and `runSuiteQL.promise`;
 * - sets with two different operators, and unions whose branches do not read a
 *   subquery, where `ORDER BY n` may be accepted;
 * - one branch and no set, for the clauses above that are not about sets.
 *
 * Each case runs its query without the FETCH (`control`) and with it (`FETCH`).
 * Every FETCH asks for one row, and the branches are literal rows from DUAL chosen
 * so that the number of rows says what was limited: one for the whole set, the
 * control's count when the FETCH was ignored, and `lastOnly` when it bound to the
 * last branch, whose first row (6) is not the lowest. `asExpected` is false when a
 * control did not give the rows the set should have. With an `ORDER BY ... DESC`
 * inside and the FETCH outside, `rows` also shows whether the order was kept: the
 * highest number if so. The unions of single rows have no `lastOnly`, because one
 * row is all their last branch has.
 *
 * No permission, and no account data. A time budget skips what is left and says so.
 *
 * `noSuiteQLFetchAfterUnion` leaves out the forms that were not tested, and its
 * comment lists them: this says which of them it can report.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @timeout 120
 * @rule noSuiteQLFetchAfterUnion
 */
define(["N/query"], (query) => ({
    async run() {
        const BUDGET_MS = 90000;
        const started = Date.now();
        const result = {};
        // Engine report: docs/verification/automation.md, "Engine report".
        result.engine = {
            graal: typeof Graal,
            guess:
                typeof Object.prototype.toSource === "function"
                    ? "2.0"
                    : typeof Promise === "function"
                      ? "2.1"
                      : "unknown",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        };

        const literals = (numbers) =>
            numbers
                .map((n) => `SELECT ${n} AS n FROM DUAL`)
                .join(" UNION ALL ");
        const branch = (numbers) => `SELECT n FROM (${literals(numbers)})`;
        const A = branch([1, 2, 3, 4]);
        const B = branch([6, 5, 4, 3]);
        const FETCH = " FETCH FIRST 1 ROWS ONLY";
        /** Each set, its rows, and its rows if only the last branch gave one, the 6. */
        const SETS = [
            { all: 8, lastOnly: 5, set: "UNION ALL" },
            { all: 6, lastOnly: 5, set: "UNION" },
            { all: 2, lastOnly: 0, set: "INTERSECT" },
            { all: 2, lastOnly: 4, set: "MINUS" },
        ];

        const numbersOf = (resultSet) =>
            resultSet.asMappedResults().map((row) => Number(row.n));
        /** Each way to run a query, giving its rows and, when paged, its `count`. */
        const CALLS = {
            runSuiteQL: (options) => ({
                rows: numbersOf(query.runSuiteQL(options)),
            }),
            "runSuiteQL.promise": async (options) => ({
                rows: numbersOf(await query.runSuiteQL.promise(options)),
            }),
            runSuiteQLPaged: (options) => {
                const paged = query.runSuiteQLPaged({
                    ...options,
                    pageSize: 5,
                });
                const rows = paged.pageRanges.flatMap((_, index) =>
                    numbersOf(paged.fetch({ index }).data),
                );
                return { pagedCount: paged.count, rows };
            },
        };
        /** The outcomes so far, since several cases share a control. */
        const seen = new Map();
        const ask = async (call, sql, params) => {
            const key = JSON.stringify([call, sql, params]);
            if (seen.has(key)) return seen.get(key);
            if (Date.now() - started > BUDGET_MS) return "SKIPPED: out of time";
            let outcome;
            try {
                const options = { query: sql };
                if (params) options.params = params;
                outcome = await CALLS[call](options);
            } catch (e) {
                outcome = `THROWS: ${e?.name}: ${e?.message}`;
            }
            seen.set(key, outcome);
            return outcome;
        };
        const readingOf = (count, all, lastOnly) => {
            if (count === 1) return "limited the whole";
            if (count === all) return "not limited";
            return count === lastOnly
                ? "limited the last branch only"
                : "neither";
        };
        /** Runs `form` without and with the clause; `form` takes the clause, or "". */
        const compare = async (
            key,
            form,
            { all, call = "runSuiteQL", clause = FETCH, lastOnly, params },
        ) => {
            const control = await ask(call, form(""));
            const fetched = await ask(call, form(clause), params);
            const measured = control.rows?.length ?? all;
            result[key] = {
                control: control.rows
                    ? { ...control, asExpected: control.rows.length === all }
                    : control,
                FETCH: fetched.rows
                    ? {
                          ...fetched,
                          reading: readingOf(
                              fetched.rows.length,
                              measured,
                              lastOnly,
                          ),
                      }
                    : fetched,
            };
        };

        const NEXT = { clause: " FETCH NEXT 1 ROWS ONLY" };
        const ROW = { clause: " FETCH FIRST 1 ROW ONLY" };
        const BOUND = { clause: " FETCH FIRST ? ROWS ONLY", params: [1] };

        // One branch: does the clause work at all where there is no set?
        const one = { all: 4 };
        await compare("one branch", (f) => `${A}${f}`, one);
        await compare("one branch, ; at the end", (f) => `${A}${f};`, one);
        await compare("one branch, ROW", (f) => `${A}${f}`, { ...one, ...ROW });
        await compare("one branch, bound", (f) => `${A}${f}`, {
            ...one,
            ...BOUND,
        });
        await compare(
            "one branch, lower case",
            (f) => `${A}${f}`.toLowerCase(),
            one,
        );
        await compare("one branch, in parentheses", (f) => `(${A})${f}`, one);
        await compare(
            "one branch, after WITH",
            (f) => `WITH a AS (${A}) SELECT n FROM a${f}`,
            one,
        );

        for (const { set, ...counts } of SETS) {
            const both = `${A} ${set} ${B}`;
            const ctes = `WITH a AS (${A}), b AS (${B})`;
            const fromCtes = `SELECT n FROM a ${set} SELECT n FROM b`;
            const plain = (f) => `${both}${f}`;
            const inside = (f) => `SELECT n FROM (${both}${f})`;
            const outside = (f) => `SELECT n FROM (${both})${f}`;
            const forms = {
                "; at the end": (f) => `${both}${f};`,
                "after WITH": (f) => `${ctes} ${fromCtes}${f}`,
                "after WITH, set in a subquery, FETCH outside": (f) =>
                    `${ctes} SELECT n FROM (${fromCtes})${f}`,
                "double parentheses": (f) => `((${both}))${f}`,
                "double parentheses in FROM, FETCH inside": (f) =>
                    `SELECT n FROM ((${both}${f}))`,
                "each branch in parentheses": (f) => `(${A}) ${set} (${B})${f}`,
                "last branch in parentheses with its own FETCH": (f) =>
                    `${A} ${set} (${B}${f})`,
                "lower case": (f) => plain(f).toLowerCase(),
                "ORDER BY 1 and FETCH in a subquery": (f) =>
                    `SELECT n FROM (${both} ORDER BY 1${f})`,
                "ORDER BY 1 DESC in a subquery, FETCH outside": (f) =>
                    `SELECT n FROM (${both} ORDER BY 1 DESC)${f}`,
                "ORDER BY 1 in parentheses, FETCH outside": (f) =>
                    `(${both} ORDER BY 1)${f}`,
                "ORDER BY n DESC in a subquery, FETCH outside": (f) =>
                    `SELECT n FROM (${both} ORDER BY n DESC)${f}`,
                "set and FETCH in parentheses": (f) => `(${both}${f})`,
            };
            // suiteql-fetch-union ran these four for the unions only.
            if (!set.startsWith("UNION")) {
                forms["ORDER BY 1"] = (f) => `${both} ORDER BY 1${f}`;
                forms["in parentheses"] = (f) => `(${both})${f}`;
                forms["in a subquery, FETCH inside"] = inside;
                await compare(`${set}, FETCH NEXT`, plain, {
                    ...counts,
                    ...NEXT,
                });
            }
            for (const [name, form] of Object.entries(forms)) {
                await compare(`${set}, ${name}`, form, counts);
            }
            await compare(`${set}, ROW`, plain, { ...counts, ...ROW });
            await compare(`${set}, bound`, plain, { ...counts, ...BOUND });
            await compare(`${set}, bound, FETCH outside a subquery`, outside, {
                ...counts,
                ...BOUND,
            });
            for (const call of ["runSuiteQLPaged", "runSuiteQL.promise"]) {
                const by = { ...counts, call };
                await compare(`${set}, ${call}`, plain, by);
                await compare(
                    `${set}, ${call}, FETCH inside a subquery`,
                    inside,
                    by,
                );
                await compare(
                    `${set}, ${call}, FETCH outside a subquery`,
                    outside,
                    by,
                );
            }
        }

        // Two operators, read from left to right. The third branch starts with a row
        // that makes `lastOnly` differ from `all`.
        const MIXED = [
            {
                all: 7,
                last: [6, 7, 1],
                lastOnly: 6,
                sets: ["UNION ALL", "UNION"],
            },
            {
                all: 4,
                last: [7, 6, 1],
                lastOnly: 6,
                sets: ["UNION ALL", "MINUS"],
            },
            {
                all: 2,
                last: [7, 6, 1],
                lastOnly: 0,
                sets: ["UNION", "INTERSECT"],
            },
            {
                all: 5,
                last: [7, 6, 1],
                lastOnly: 3,
                sets: ["MINUS", "UNION ALL"],
            },
        ];
        for (const { last, sets, ...counts } of MIXED) {
            const name = sets.join(" then ");
            const three = `${A} ${sets[0]} ${B} ${sets[1]} ${branch(last)}`;
            await compare(name, (f) => `${three}${f}`, counts);
            await compare(
                `${name}, FETCH outside a subquery`,
                (f) => `SELECT n FROM (${three})${f}`,
                counts,
            );
        }

        // Branches that read no subquery: the AI connector accepted `ORDER BY n` here.
        const [FIRST_ROW, SECOND_ROW, THIRD_ROW] = [2, 1, 3].map((n) =>
            literals([n]),
        );
        for (const set of ["UNION ALL", "UNION"]) {
            const rows = `${FIRST_ROW} ${set} ${SECOND_ROW} ${set} ${THIRD_ROW}`;
            const forms = {
                "ORDER BY n": (f) => `${rows} ORDER BY n${f}`,
                "ORDER BY n and FETCH in a subquery": (f) =>
                    `SELECT n FROM (${rows} ORDER BY n${f})`,
                "ORDER BY n DESC in a subquery, FETCH outside": (f) =>
                    `SELECT n FROM (${rows} ORDER BY n DESC)${f}`,
                "ORDER BY n in parentheses, FETCH outside": (f) =>
                    `(${rows} ORDER BY n)${f}`,
            };
            for (const [name, form] of Object.entries(forms)) {
                await compare(`${set} of single rows, ${name}`, form, {
                    all: 3,
                });
            }
        }
        return result;
    },
}));
```

## Results

```json
{
    "INTERSECT, ; at the end": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, FETCH NEXT": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, ORDER BY 1": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, ORDER BY 1 DESC in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [4]
        },
        "control": {
            "asExpected": true,
            "rows": [4, 3]
        }
    },
    "INTERSECT, ORDER BY 1 and FETCH in a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, ORDER BY 1 in parentheses, FETCH outside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, ORDER BY n DESC in a subquery, FETCH outside": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) INTERSECT SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n DESC) FETCH FIRST 1 ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,327, token code:0)",
        "control": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Unknown identifier 'n'. Available identifiers are: {}"
    },
    "INTERSECT, ROW": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, after WITH": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, after WITH, set in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [3]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, bound": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) INTERSECT SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) FETCH FIRST ? ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,295, token code:0)",
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, bound, FETCH outside a subquery": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) INTERSECT SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL)) FETCH FIRST ? ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,311, token code:0)",
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, double parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, double parentheses in FROM, FETCH inside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, each branch in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, in a subquery, FETCH inside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, last branch in parentheses with its own FETCH": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [3]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, lower case": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, runSuiteQL.promise": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, runSuiteQL.promise, FETCH inside a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, runSuiteQL.promise, FETCH outside a subquery": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [3]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "INTERSECT, runSuiteQLPaged": {
        "FETCH": {
            "pagedCount": 2,
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 2,
            "rows": [3, 4]
        }
    },
    "INTERSECT, runSuiteQLPaged, FETCH inside a subquery": {
        "FETCH": {
            "pagedCount": 2,
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 2,
            "rows": [3, 4]
        }
    },
    "INTERSECT, runSuiteQLPaged, FETCH outside a subquery": {
        "FETCH": {
            "pagedCount": 1,
            "reading": "limited the whole",
            "rows": [3]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 2,
            "rows": [3, 4]
        }
    },
    "INTERSECT, set and FETCH in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [3, 4]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 4]
        }
    },
    "MINUS then UNION ALL": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 7, 6, 1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 7, 6, 1]
        }
    },
    "MINUS then UNION ALL, FETCH outside a subquery": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 7, 6, 1]
        }
    },
    "MINUS, ; at the end": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, FETCH NEXT": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, ORDER BY 1": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, ORDER BY 1 DESC in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [2]
        },
        "control": {
            "asExpected": true,
            "rows": [2, 1]
        }
    },
    "MINUS, ORDER BY 1 and FETCH in a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, ORDER BY 1 in parentheses, FETCH outside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, ORDER BY n DESC in a subquery, FETCH outside": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) MINUS SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n DESC) FETCH FIRST 1 ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,323, token code:0)",
        "control": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Unknown identifier 'n'. Available identifiers are: {}"
    },
    "MINUS, ROW": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, after WITH": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, after WITH, set in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, bound": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) MINUS SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) FETCH FIRST ? ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,291, token code:0)",
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, bound, FETCH outside a subquery": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) MINUS SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL)) FETCH FIRST ? ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,307, token code:0)",
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, double parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, double parentheses in FROM, FETCH inside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, each branch in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, in a subquery, FETCH inside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, last branch in parentheses with its own FETCH": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, lower case": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, runSuiteQL.promise": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, runSuiteQL.promise, FETCH inside a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, runSuiteQL.promise, FETCH outside a subquery": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "MINUS, runSuiteQLPaged": {
        "FETCH": {
            "pagedCount": 2,
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 2,
            "rows": [1, 2]
        }
    },
    "MINUS, runSuiteQLPaged, FETCH inside a subquery": {
        "FETCH": {
            "pagedCount": 2,
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 2,
            "rows": [1, 2]
        }
    },
    "MINUS, runSuiteQLPaged, FETCH outside a subquery": {
        "FETCH": {
            "pagedCount": 1,
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 2,
            "rows": [1, 2]
        }
    },
    "MINUS, set and FETCH in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2]
        }
    },
    "UNION ALL of single rows, ORDER BY n": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3]
        }
    },
    "UNION ALL of single rows, ORDER BY n DESC in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [3]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 2, 1]
        }
    },
    "UNION ALL of single rows, ORDER BY n and FETCH in a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3]
        }
    },
    "UNION ALL of single rows, ORDER BY n in parentheses, FETCH outside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3]
        }
    },
    "UNION ALL then MINUS": {
        "FETCH": {
            "reading": "not limited",
            "rows": [2, 3, 4, 5]
        },
        "control": {
            "asExpected": true,
            "rows": [2, 3, 4, 5]
        }
    },
    "UNION ALL then MINUS, FETCH outside a subquery": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [2]
        },
        "control": {
            "asExpected": true,
            "rows": [2, 3, 4, 5]
        }
    },
    "UNION ALL then UNION": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6, 7]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6, 7]
        }
    },
    "UNION ALL then UNION, FETCH outside a subquery": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6, 7]
        }
    },
    "UNION ALL, ; at the end": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, ORDER BY 1 DESC in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [6]
        },
        "control": {
            "asExpected": true,
            "rows": [6, 5, 4, 4, 3, 3, 2, 1]
        }
    },
    "UNION ALL, ORDER BY 1 and FETCH in a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 3, 4, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 3, 4, 4, 5, 6]
        }
    },
    "UNION ALL, ORDER BY 1 in parentheses, FETCH outside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 3, 4, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 3, 4, 4, 5, 6]
        }
    },
    "UNION ALL, ORDER BY n DESC in a subquery, FETCH outside": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) UNION ALL SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n DESC) FETCH FIRST 1 ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,327, token code:0)",
        "control": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Unknown identifier 'n'. Available identifiers are: {}"
    },
    "UNION ALL, ROW": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, after WITH": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, after WITH, set in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, bound": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) UNION ALL SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) FETCH FIRST ? ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,295, token code:0)",
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, bound, FETCH outside a subquery": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) UNION ALL SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL)) FETCH FIRST ? ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,311, token code:0)",
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, double parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, double parentheses in FROM, FETCH inside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, each branch in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, last branch in parentheses with its own FETCH": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, lower case": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, runSuiteQL.promise": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, runSuiteQL.promise, FETCH inside a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, runSuiteQL.promise, FETCH outside a subquery": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION ALL, runSuiteQLPaged": {
        "FETCH": {
            "pagedCount": 8,
            "reading": "not limited",
            "rows": [1, 2, 3, 3, 4, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 8,
            "rows": [1, 2, 3, 3, 4, 4, 5, 6]
        }
    },
    "UNION ALL, runSuiteQLPaged, FETCH inside a subquery": {
        "FETCH": {
            "pagedCount": 8,
            "reading": "not limited",
            "rows": [1, 2, 3, 3, 4, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 8,
            "rows": [1, 2, 3, 3, 4, 4, 5, 6]
        }
    },
    "UNION ALL, runSuiteQLPaged, FETCH outside a subquery": {
        "FETCH": {
            "pagedCount": 1,
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 8,
            "rows": [1, 2, 3, 3, 4, 4, 5, 6]
        }
    },
    "UNION ALL, set and FETCH in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 6, 5, 4, 3]
        }
    },
    "UNION of single rows, ORDER BY n": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3]
        }
    },
    "UNION of single rows, ORDER BY n DESC in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [3]
        },
        "control": {
            "asExpected": true,
            "rows": [3, 2, 1]
        }
    },
    "UNION of single rows, ORDER BY n and FETCH in a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3]
        }
    },
    "UNION of single rows, ORDER BY n in parentheses, FETCH outside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3]
        }
    },
    "UNION then INTERSECT": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 6]
        }
    },
    "UNION then INTERSECT, FETCH outside a subquery": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 6]
        }
    },
    "UNION, ; at the end": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, ORDER BY 1 DESC in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [6]
        },
        "control": {
            "asExpected": true,
            "rows": [6, 5, 4, 3, 2, 1]
        }
    },
    "UNION, ORDER BY 1 and FETCH in a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, ORDER BY 1 in parentheses, FETCH outside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, ORDER BY n DESC in a subquery, FETCH outside": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) UNION SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) ORDER BY n DESC) FETCH FIRST 1 ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,323, token code:0)",
        "control": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Unknown identifier 'n'. Available identifiers are: {}"
    },
    "UNION, ROW": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, after WITH": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, after WITH, set in a subquery, FETCH outside": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, bound": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) UNION SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL) FETCH FIRST ? ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,291, token code:0)",
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, bound, FETCH outside a subquery": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) UNION SELECT n FROM (SELECT 6 AS n FROM DUAL UNION ALL SELECT 5 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL)) FETCH FIRST ? ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,307, token code:0)",
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, double parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, double parentheses in FROM, FETCH inside": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, each branch in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, last branch in parentheses with its own FETCH": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, lower case": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, runSuiteQL.promise": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, runSuiteQL.promise, FETCH inside a subquery": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, runSuiteQL.promise, FETCH outside a subquery": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, runSuiteQLPaged": {
        "FETCH": {
            "pagedCount": 6,
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 6,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, runSuiteQLPaged, FETCH inside a subquery": {
        "FETCH": {
            "pagedCount": 6,
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 6,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, runSuiteQLPaged, FETCH outside a subquery": {
        "FETCH": {
            "pagedCount": 1,
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "pagedCount": 6,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "UNION, set and FETCH in parentheses": {
        "FETCH": {
            "reading": "not limited",
            "rows": [1, 2, 3, 4, 5, 6]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4, 5, 6]
        }
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "one branch": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4]
        }
    },
    "one branch, ; at the end": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4]
        }
    },
    "one branch, ROW": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4]
        }
    },
    "one branch, after WITH": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4]
        }
    },
    "one branch, bound": {
        "FETCH": "THROWS: SSS_SEARCH_ERROR_OCCURRED: Search error occurred: Failed to parse SQL [SELECT n FROM (SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL UNION ALL SELECT 4 AS n FROM DUAL) FETCH FIRST ? ROWS ONLY]: syntax error, state:0(10102) near: FETCH(1,143, token code:0)",
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4]
        }
    },
    "one branch, in parentheses": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4]
        }
    },
    "one branch, lower case": {
        "FETCH": {
            "reading": "limited the whole",
            "rows": [1]
        },
        "control": {
            "asExpected": true,
            "rows": [1, 2, 3, 4]
        }
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 2820,
        "before": 5000
    }
}
```

## Explanation

[suiteql-fetch-union](suiteql-fetch-union.md) showed that `FETCH FIRST` directly after a set operator is ignored without an error. This ran the forms it left out, each asking for one row. Every control that ran gave the rows its set should have.

**Ignored without an error, so every row came back,** for `UNION ALL`, `UNION`, `INTERSECT` and `MINUS` alike:

- the set after a `WITH` clause;
- each branch in parentheses, `(A) UNION (B) FETCH ...`;
- the set and its `FETCH` in parentheses, `(A UNION B FETCH ...)`;
- `ORDER BY 1` in the parentheses and the `FETCH` after them, and both in a subquery;
- double parentheses, with the `FETCH` after them or inside them in `FROM`;
- a `;` at the end, `ROW` for `ROWS`, and lower case;
- `runSuiteQL.promise` and `runSuiteQLPaged`, directly after the set and inside a subquery. The `count` of the paged call is the full number of rows too.

**The gaps for `INTERSECT` and `MINUS` are closed:** the `FETCH` is ignored after `ORDER BY 1`, after the set in parentheses, in a subquery that holds the set, and as `FETCH NEXT`, as it was for the two unions.

**Two different operators are no exception:** `UNION ALL` then `UNION`, `UNION ALL` then `MINUS`, `UNION` then `INTERSECT`, and `MINUS` then `UNION ALL`.

**A last branch in parentheses with its own `FETCH` limits the whole set.** `A UNION ALL (B FETCH FIRST 1 ROWS ONLY)` gave one row, not the first branch and one row more, and so did the other three operators. That is not what the query says either, but the rows are limited.

**A `FETCH` outside a subquery that holds the set limits it,** also after `WITH`, with two operators, with `runSuiteQL.promise` and with `runSuiteQLPaged`, whose `count` is then 1. An `ORDER BY 1 DESC` in the subquery is kept: the one row was the highest.

**`ORDER BY n` depends on the branches.** Where the branches read a subquery, `ORDER BY n` in the subquery with the set failed: `Unknown identifier 'n'` without a `FETCH`, and a syntax error near `FETCH` with one outside it. Where the branches are `SELECT 1 AS n FROM DUAL`, it is accepted. There the `FETCH` is ignored directly after it, in the subquery and after the parentheses, and limits the rows from outside the subquery. That was known through the AI connector only (#403).

**A bound `FETCH FIRST ? ROWS ONLY` fails to parse,** with a syntax error near `FETCH`: on one branch with no set, directly after each set, and outside a subquery. So the count has to be in the text of the query.

With no set operator, the clause limited the rows with a `;`, as `ROW`, in lower case, in parentheses and after a `WITH`.

It ran in a RESTlet over literal rows from `DUAL`, always for one row. Not tested: a set in parentheses with an `ORDER BY` after them, a set in `IN (...)`, a set with an `OFFSET`, `INTERSECT ALL` and `MINUS ALL`, and `runSuiteQLPaged.promise`.

## Decision

[`noSuiteQLFetchAfterUnion`](../../rules/noSuiteQLFetchAfterUnion.md) reports the same queries as before. What it reported as inferred is now verified, except for other queries and counts and for `runSuiteQLPaged.promise`, and its comment and page say so.

It still leaves out forms that are ignored here: a `WITH`, each branch in parentheses, a `FETCH` in parentheses that do not follow `FROM`, double parentheses, a `;`, `ROW`, and `INTERSECT` and `MINUS` in parentheses, in a subquery or with an `ORDER BY`. Reporting them is left for a later change. It is right to leave out a last branch with its own `FETCH`, whose rows are limited, and a bound count, which fails with an error of its own.

C-042 cites this page. There is no `suiteql-fetch-union-more.expect.json`: most queries have no `ORDER BY`, so the order of their rows may change.
