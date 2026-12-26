# `N/query` refuses a column with both `fieldId` and `formula`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/query-column-field-and-formula.js](../../../verification/probes/query-column-field-and-formula.js)
- **Contradictions settled:** C-061
- **Issue:** [#323](https://github.com/nemchik/biome-plugin-suitescript/issues/323), [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347), [#364](https://github.com/nemchik/biome-plugin-suitescript/issues/364)

## Test

```js
/**
 * What does `N/query` do with a column that sets both `fieldId` and `formula`
 * (#323)? Oracle says the two "cannot be set at the same time", without naming an
 * error. `noQueryColumnFieldAndFormula` reports such a column as an error, but
 * whether NetSuite refuses it, or silently uses one of the two, is unverified.
 *
 * The rule reports a column given to a `createColumn` call and one written as a
 * plain object in `columns`, so three ways are tried: `Query.createColumn`,
 * `Component.createColumn` (on the query's root) and a plain object passed to
 * `query.create`. Each way takes the same columns: `fieldId` alone and `formula`
 * alone (the controls), then both, each formula with and without its `type`.
 *
 * Creating and running are separate steps, so an error names the step it came
 * from. For a column that was accepted: what the column object then holds, the
 * SuiteQL NetSuite makes of the query, and whether the first row holds the
 * formula's constant or something else. No field value is returned.
 *
 * Read only, on customers (`LIST_CUSTJOB` VIEW, the same set as
 * search-createcolumn-string, so no new execution role). It reads one page of
 * five rows per case, and skips the runs left when time is short.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission LIST_CUSTJOB VIEW
 * @rule noQueryColumnFieldAndFormula
 */
define(["N/query"], (query) => ({
    run() {
        const BUDGET_MS = 28000;
        const started = Date.now();
        const result = {};
        const failure = (e) => `THROWS: ${e?.name}: ${e?.message}`;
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

        const TEXT = "ssv formula";
        const fieldId = "id";
        const formula = `'${TEXT}'`;
        const type = query.ReturnType.STRING;
        const queryType = query.Type.CUSTOMER ?? "customer";
        const COLUMNS = {
            "both, no type": { fieldId, formula },
            "both, with type": { fieldId, formula, type },
            "fieldId alone (control)": { fieldId },
            "formula alone, no type (control)": { formula },
            "formula alone, with type (control)": { formula, type },
        };
        const WAYS = {
            "Component.createColumn": (options) => {
                const q = query.create({ type: queryType });
                q.columns = [q.root.createColumn(options)];
                return q;
            },
            "plain object in query.create": (options) =>
                query.create({ columns: [options], type: queryType }),
            "Query.createColumn": (options) => {
                const q = query.create({ type: queryType });
                q.columns = [q.createColumn(options)];
                return q;
            },
        };

        /** One step's outcome, so a failed step leaves the others' results. */
        const step = (out, key, fn) => {
            try {
                out[key] = fn();
            } catch (e) {
                out[key] = failure(e);
            }
        };
        /** Which of the two a value came from, never the value itself. */
        const source = (value) => {
            if (value === TEXT) return "the formula's constant";
            return value === null || value === undefined
                ? String(value)
                : `another value, a ${typeof value}`;
        };
        const firstValue = (q) => {
            if (Date.now() - started > BUDGET_MS) return "SKIPPED: out of time";
            const paged = q.runPaged({ pageSize: 5 });
            if (paged.count === 0) return "ran, no rows";
            const [row] = paged.fetch({ index: 0 }).data.results;
            return {
                "first value": source(row.values[0]),
                "values in a row": row.values.length,
            };
        };

        for (const [way, create] of Object.entries(WAYS)) {
            for (const [name, options] of Object.entries(COLUMNS)) {
                const out = {};
                result[`${way}: ${name}`] = out;
                let q;
                try {
                    q = create({ ...options });
                    out.create = "accepted";
                } catch (e) {
                    out.create = failure(e);
                    continue;
                }
                step(out, "the column holds", () => {
                    const [column] = q.columns;
                    return {
                        fieldId: String(column.fieldId),
                        formula: String(column.formula),
                        type: String(column.type),
                    };
                });
                step(out, "SuiteQL", () =>
                    String(q.toSuiteQL().query).slice(0, 300),
                );
                step(out, "run", () => firstValue(q));
            }
        }
        return result;
    },
}));
```

## Results

```json
{
    "Component.createColumn: both, no type": {
        "create": "THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments."
    },
    "Component.createColumn: both, with type": {
        "create": "THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments."
    },
    "Component.createColumn: fieldId alone (control)": {
        "SuiteQL": "SELECT \n  BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/\nFROM \n  Customer\n",
        "create": "accepted",
        "run": {
            "first value": "another value, a number",
            "values in a row": 1
        },
        "the column holds": {
            "fieldId": "id",
            "formula": "null",
            "type": "null"
        }
    },
    "Component.createColumn: formula alone, no type (control)": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Component.createColumn: formula alone, with type (control)": {
        "SuiteQL": "SELECT \n  BUILTIN_RESULT.TYPE_STRING('ssv formula') AS \"ssv formula\" /*'ssv formula'*/\nFROM \n  Customer\n",
        "create": "accepted",
        "run": {
            "first value": "the formula's constant",
            "values in a row": 1
        },
        "the column holds": {
            "fieldId": "null",
            "formula": "'ssv formula'",
            "type": "STRING"
        }
    },
    "Query.createColumn: both, no type": {
        "create": "THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments."
    },
    "Query.createColumn: both, with type": {
        "create": "THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments."
    },
    "Query.createColumn: fieldId alone (control)": {
        "SuiteQL": "SELECT \n  BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/\nFROM \n  Customer\n",
        "create": "accepted",
        "run": {
            "first value": "another value, a number",
            "values in a row": 1
        },
        "the column holds": {
            "fieldId": "id",
            "formula": "null",
            "type": "null"
        }
    },
    "Query.createColumn: formula alone, no type (control)": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createColumn: formula alone, with type (control)": {
        "SuiteQL": "SELECT \n  BUILTIN_RESULT.TYPE_STRING('ssv formula') AS \"ssv formula\" /*'ssv formula'*/\nFROM \n  Customer\n",
        "create": "accepted",
        "run": {
            "first value": "the formula's constant",
            "values in a row": 1
        },
        "the column holds": {
            "fieldId": "null",
            "formula": "'ssv formula'",
            "type": "STRING"
        }
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "plain object in query.create: both, no type": {
        "create": "THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments."
    },
    "plain object in query.create: both, with type": {
        "create": "THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments."
    },
    "plain object in query.create: fieldId alone (control)": {
        "SuiteQL": "SELECT \n  BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/\nFROM \n  Customer\n",
        "create": "accepted",
        "run": {
            "first value": "another value, a number",
            "values in a row": 1
        },
        "the column holds": {
            "fieldId": "id",
            "formula": "null",
            "type": "null"
        }
    },
    "plain object in query.create: formula alone, no type (control)": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "plain object in query.create: formula alone, with type (control)": {
        "SuiteQL": "SELECT \n  BUILTIN_RESULT.TYPE_STRING('ssv formula') AS \"ssv formula\" /*'ssv formula'*/\nFROM \n  Customer\n",
        "create": "accepted",
        "run": {
            "first value": "the formula's constant",
            "values in a row": 1
        },
        "the column holds": {
            "fieldId": "null",
            "formula": "'ssv formula'",
            "type": "STRING"
        }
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
        "after": 4940,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

A column with both properties threw `MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments.` when it was created, with and without a `type`, in all three ways the rule reads: `Query.createColumn`, `Component.createColumn` and a plain object in the `columns` of `query.create`. No query ran.

The controls worked: `fieldId` alone, and `formula` with a `type`, were accepted, and each query ran and gave the expected value.

Oracle's pages for [`Column.fieldId`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510788976.html) and [`Column.formula`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510789062.html) say the two "cannot be set at the same time". That is right, and this is the error they do not name.

A `formula` without a `type` threw too, in all three ways: `INVALID_FORMULA_TYPE: Invalid formula type: null`. [`requireQueryOptions`](../../rules/requireQueryOptions.md) reports all three.

Oracle's parameter table for [`Query.createColumn`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510780373.html) says `type` is "required if options.formula is used", which holds for the formula tested, a constant string. The same page's text calls it "the optional parameter options.type", and the type definitions make it optional, "in case it is not determined correctly from the formula" (C-061). The [`query.create`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510275581.html) page says `createColumn` is called on each object in `columns`, which fits the same error there. The `Column.formula` page does not mention that `type` is required. Not tested here: any other formula, and a formula in a condition or in the `sort` of `query.create`. [query-condition-sort-formula-type](query-condition-sort-formula-type.md) tested those later, and each threw the same error without a `type` (C-062).

It ran in a RESTlet, on the customer query type. There is no `query-column-field-and-formula.expect.json`.

## Decision

[`noQueryColumnFieldAndFormula`](../../rules/noQueryColumnFieldAndFormula.md) stays an `error` in `recommended`, now verified. Its comment and page cite this result.

[`requireQueryOptions`](../../rules/requireQueryOptions.md) stays an `error` in `recommended`. It already reported a `createColumn` call with a `formula` and no `type`, and now reports such a column written inline in `query.create` too (#364). A column there that also has a `fieldId` is left to `noQueryColumnFieldAndFormula`, since NetSuite refuses it with or without a `type`.
