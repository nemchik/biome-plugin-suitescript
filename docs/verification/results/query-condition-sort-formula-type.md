# `N/query` needs a `type` with every `formula`, and an `operator` in every condition

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-26
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/query-condition-sort-formula-type.js](../../../verification/probes/query-condition-sort-formula-type.js)
- **Contradictions settled:** C-061 (more formulas), C-062, C-063
- **Issue:** [#426](https://github.com/nemchik/biome-plugin-suitescript/issues/426), [#364](https://github.com/nemchik/biome-plugin-suitescript/issues/364)
- **Type definitions repo:** [query-create-plain-options](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/verification/results/query-create-plain-options.md) ran a plain `condition` with a `formula`, a `type` and an `operator`, which was accepted, as here. It has no case without a `type`.

## Test

```js
/**
 * Does `N/query` need a `type` beside a `formula` outside a column (#426)? The
 * type definitions and Oracle's `createCondition` page each say both that it is
 * required and that it is optional (contradiction C-062). For a column a constant
 * string without a `type` throws `INVALID_FORMULA_TYPE`
 * (query-column-field-and-formula, C-061), but Oracle's formulas page says a type
 * "might be required if the return type cannot be determined automatically", so
 * other formulas may do without. `requireQueryOptions` reports a `createCondition`
 * and a `createColumn` with a `formula` and no `type`.
 *
 * Ways: `Query.createCondition`, `Component.createCondition` (on the query's
 * root), a plain object as the `condition` of `query.create`, a plain object in
 * its `sort`, and `Query.createColumn`. Oracle says `query.create` calls
 * `createColumn` and `createSort` on each `sort` object, without giving its shape,
 * so two are tried: the column's options in the object itself, and in its `column`.
 *
 * Formulas: a constant string, a constant number, a field, and two functions over
 * a field, each with and without its `type`. Each condition also comes with and
 * without `operator` and `values`, since one overload of the type definitions has
 * neither, and conditions get one formula more, a comparison (`{id} > 0`), which
 * can stand without an operator. Every condition with an operator is true for
 * every customer.
 *
 * Controls: each formula with its `type`; `fieldId` in place of a formula, once
 * for each way (a way whose `fieldId` control fails says nothing about `type`);
 * and the constant string in `createColumn` without a type, known to throw.
 *
 * Creating, assigning to the query, what the object then holds, the generated
 * SuiteQL and running are separate steps, so an error names its step. A run says
 * only whether there were rows and, for a column, the kind of its first value: no
 * field value and no count is returned.
 *
 * Every case is created first, which reads no record. Then the accepted ones run,
 * those without a `type` first, one page of five rows each, until time is short.
 * `next from` names the first run left: pass it as `--param from=<n>` to go on
 * from there without a new deploy. The first run takes `--param from=0`.
 *
 * Read only, on customers (`LIST_CUSTJOB` VIEW, the same set as
 * query-column-field-and-formula, so no new execution role).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @param from ^[0-9]{1,3}$
 * @permission LIST_CUSTJOB VIEW
 * @rule requireQueryOptions
 */
define(["N/query"], (query) => ({
    run({ from }) {
        const BUDGET_MS = 28000;
        const started = Date.now();
        const outOfTime = () => Date.now() - started > BUDGET_MS;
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
        const NUMBER = 1;
        const queryType = query.Type.CUSTOMER ?? "customer";
        const { Operator, ReturnType } = query;
        const FORMULAS = {
            "constant number": {
                formula: String(NUMBER),
                operator: Operator.EQUAL,
                type: ReturnType.INTEGER,
                values: [NUMBER],
            },
            "constant string": {
                formula: `'${TEXT}'`,
                operator: Operator.IS,
                type: ReturnType.STRING,
                values: [TEXT],
            },
            "field {id}": {
                formula: "{id}",
                operator: Operator.GREATER,
                type: ReturnType.INTEGER,
                values: [0],
            },
            "function TO_CHAR({id})": {
                formula: "TO_CHAR({id})",
                operator: Operator.IS_NOT,
                type: ReturnType.STRING,
                values: [TEXT],
            },
            "function UPPER({entityid})": {
                formula: "UPPER({entityid})",
                operator: Operator.IS_NOT,
                type: ReturnType.STRING,
                values: [TEXT],
            },
        };
        const COMPARISON = {
            "comparison {id} > 0": {
                formula: "{id} > 0",
                operator: Operator.IS,
                type: ReturnType.BOOLEAN,
                values: [true],
            },
        };
        const FIELD = { fieldId: "id" };
        const FIELD_CONDITION = {
            ...FIELD,
            operator: Operator.GREATER,
            values: [0],
        };

        /** A query on customers whose one column is the id. */
        const customers = (more = {}) =>
            query.create({ columns: [{ ...FIELD }], type: queryType, ...more });
        /** Creates an object with a method, then sets it on the query, as two steps. */
        const byMethod = (make, assign) => (options, out) => {
            const q = customers();
            const made = make(q, options);
            out.create = "accepted";
            assign(q, made);
            out.assign = "accepted";
            return q;
        };
        const inCreate = (more) => (options, out) => {
            const q = customers(more(options));
            out.create = "accepted";
            return q;
        };
        const setCondition = (q, made) => {
            q.condition = made;
        };
        const CONDITION_WAYS = {
            "Component.createCondition": byMethod(
                (q, options) => q.root.createCondition(options),
                setCondition,
            ),
            "condition of query.create": inCreate((condition) => ({
                condition,
            })),
            "Query.createCondition": byMethod(
                (q, options) => q.createCondition(options),
                setCondition,
            ),
        };
        const OTHER_WAYS = {
            "Query.createColumn": {
                create: byMethod(
                    (q, options) => q.createColumn(options),
                    (q, made) => {
                        q.columns = [made];
                    },
                ),
                held: (q) => q.columns[0],
            },
            "sort of query.create, column options in `column`": {
                create: inCreate((column) => ({ sort: [{ column }] })),
                held: (q) => q.sort[0].column,
            },
            "sort of query.create, column options in the object": {
                create: inCreate((column) => ({ sort: [{ ...column }] })),
                held: (q) => q.sort[0].column,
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
        /** The accepted cases, to run once every case is created. */
        const accepted = [];
        const ask = (key, { create, held }, options) => {
            const out = {};
            result[key] = out;
            if (outOfTime()) {
                out.create = "SKIPPED: out of time";
                return;
            }
            let q;
            try {
                // A copy: NetSuite may change the object it is given.
                q = create({ ...options }, out);
            } catch (e) {
                out[out.create ? "assign" : "create"] = failure(e);
                return;
            }
            step(out, "the object holds", () => {
                const { fieldId, formula, type } = held(q);
                return {
                    fieldId: String(fieldId),
                    formula: String(formula),
                    type: String(type),
                };
            });
            step(out, "SuiteQL", () =>
                String(q.toSuiteQL().query)
                    .replace(/\s+/g, " ")
                    .trim()
                    .slice(0, 400),
            );
            const isColumn = key.startsWith("Query.createColumn");
            accepted.push({ isColumn, out, q, typed: "type" in options });
        };

        for (const [way, create] of Object.entries(CONDITION_WAYS)) {
            const target = { create, held: (q) => q.condition };
            ask(`${way}: fieldId (control)`, target, FIELD_CONDITION);
            const formulas = { ...FORMULAS, ...COMPARISON };
            for (const [name, options] of Object.entries(formulas)) {
                const { formula, operator, type, values } = options;
                const key = `${way}: ${name}`;
                ask(`${key}, operator, no type`, target, {
                    formula,
                    operator,
                    values,
                });
                ask(`${key}, operator, type (control)`, target, options);
                ask(`${key}, no operator, no type`, target, { formula });
                ask(`${key}, no operator, type (control)`, target, {
                    formula,
                    type,
                });
            }
        }
        for (const [way, target] of Object.entries(OTHER_WAYS)) {
            ask(`${way}: fieldId (control)`, target, FIELD);
            for (const [name, { formula, type }] of Object.entries(FORMULAS)) {
                ask(`${way}: ${name}, no type`, target, { formula });
                ask(`${way}: ${name}, type (control)`, target, {
                    formula,
                    type,
                });
            }
        }

        /** What kind of value a column gave, never the value itself. */
        const kind = (value) => {
            if (value === TEXT || value === NUMBER) {
                return `the constant, a ${typeof value}`;
            }
            return value === null || value === undefined
                ? String(value)
                : `a ${typeof value}`;
        };
        const run = ({ isColumn, q }) => {
            const paged = q.runPaged({ pageSize: 5 });
            if (paged.count === 0) return "ran, no rows";
            const [row] = paged.fetch({ index: 0 }).data.results;
            return isColumn
                ? `ran, first value: ${kind(row.values[0])}`
                : "ran";
        };
        const runs = [
            ...accepted.filter(({ typed }) => !typed),
            ...accepted.filter(({ typed }) => typed),
        ];
        const first = Number(from);
        let next = "none, every case ran";
        for (const [index, item] of runs.entries()) {
            if (index < first) item.out.run = "NOT RUN: before `from`";
            else if (outOfTime()) {
                if (typeof next === "string") next = index;
                item.out.run = "SKIPPED: out of time";
            } else step(item.out, "run", () => run(item));
        }
        result["next from"] = next;
        return result;
    },
}));
```

## Results

```json
{
    "Component.createCondition: comparison {id} > 0, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: comparison {id} > 0, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: comparison {id} > 0, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Component.createCondition: comparison {id} > 0, operator, type (control)": {
        "SuiteQL": "THROWS: YOUR_FORMULA_CONTAINS_A_SYNTAX_ERROR: Your formula contains a syntax error.",
        "assign": "accepted",
        "create": "accepted",
        "run": "THROWS: YOUR_FORMULA_CONTAINS_A_SYNTAX_ERROR: Your formula contains a syntax error.",
        "the object holds": {
            "fieldId": "null",
            "formula": "{id} > 0",
            "type": "BOOLEAN"
        }
    },
    "Component.createCondition: constant number, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: constant number, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: constant number, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Component.createCondition: constant number, operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE 1 = ?",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "1",
            "type": "INTEGER"
        }
    },
    "Component.createCondition: constant string, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: constant string, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: constant string, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Component.createCondition: constant string, operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE 'SSV FORMULA' = ?",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "'ssv formula'",
            "type": "STRING"
        }
    },
    "Component.createCondition: field {id}, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: field {id}, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: field {id}, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Component.createCondition: field {id}, operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE Customer.\"ID\" > ?",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "{id}",
            "type": "INTEGER"
        }
    },
    "Component.createCondition: fieldId (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE Customer.\"ID\" > ?",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "id",
            "formula": "null",
            "type": "null"
        }
    },
    "Component.createCondition: function TO_CHAR({id}), no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: function TO_CHAR({id}), no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: function TO_CHAR({id}), operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Component.createCondition: function TO_CHAR({id}), operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE UPPER(TO_CHAR(Customer.\"ID\")) != ? OR TO_CHAR(Customer.\"ID\") IS NULL",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "TO_CHAR({id})",
            "type": "STRING"
        }
    },
    "Component.createCondition: function UPPER({entityid}), no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: function UPPER({entityid}), no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Component.createCondition: function UPPER({entityid}), operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Component.createCondition: function UPPER({entityid}), operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE UPPER(UPPER(Customer.entityid)) != ? OR UPPER(Customer.entityid) IS NULL",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "UPPER({entityid})",
            "type": "STRING"
        }
    },
    "Query.createColumn: constant number, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createColumn: constant number, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(1) AS \"1\" /*1*/ FROM Customer",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran, first value: the constant, a number",
        "the object holds": {
            "fieldId": "null",
            "formula": "1",
            "type": "INTEGER"
        }
    },
    "Query.createColumn: constant string, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createColumn: constant string, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_STRING('ssv formula') AS \"ssv formula\" /*'ssv formula'*/ FROM Customer",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran, first value: the constant, a string",
        "the object holds": {
            "fieldId": "null",
            "formula": "'ssv formula'",
            "type": "STRING"
        }
    },
    "Query.createColumn: field {id}, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createColumn: field {id}, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id}*/ FROM Customer",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran, first value: a number",
        "the object holds": {
            "fieldId": "null",
            "formula": "{id}",
            "type": "INTEGER"
        }
    },
    "Query.createColumn: fieldId (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran, first value: a number",
        "the object holds": {
            "fieldId": "id",
            "formula": "null",
            "type": "null"
        }
    },
    "Query.createColumn: function TO_CHAR({id}), no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createColumn: function TO_CHAR({id}), type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_STRING(TO_CHAR(Customer.\"ID\")) AS TO_CHARid /*TO_CHAR({id})*/ FROM Customer",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran, first value: a string",
        "the object holds": {
            "fieldId": "null",
            "formula": "TO_CHAR({id})",
            "type": "STRING"
        }
    },
    "Query.createColumn: function UPPER({entityid}), no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createColumn: function UPPER({entityid}), type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_STRING(UPPER(Customer.entityid)) AS UPPERentityid /*UPPER({entityid})*/ FROM Customer",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran, first value: a string",
        "the object holds": {
            "fieldId": "null",
            "formula": "UPPER({entityid})",
            "type": "STRING"
        }
    },
    "Query.createCondition: comparison {id} > 0, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: comparison {id} > 0, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: comparison {id} > 0, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createCondition: comparison {id} > 0, operator, type (control)": {
        "SuiteQL": "THROWS: YOUR_FORMULA_CONTAINS_A_SYNTAX_ERROR: Your formula contains a syntax error.",
        "assign": "accepted",
        "create": "accepted",
        "run": "THROWS: YOUR_FORMULA_CONTAINS_A_SYNTAX_ERROR: Your formula contains a syntax error.",
        "the object holds": {
            "fieldId": "null",
            "formula": "{id} > 0",
            "type": "BOOLEAN"
        }
    },
    "Query.createCondition: constant number, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: constant number, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: constant number, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createCondition: constant number, operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE 1 = ?",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "1",
            "type": "INTEGER"
        }
    },
    "Query.createCondition: constant string, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: constant string, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: constant string, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createCondition: constant string, operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE 'SSV FORMULA' = ?",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "'ssv formula'",
            "type": "STRING"
        }
    },
    "Query.createCondition: field {id}, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: field {id}, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: field {id}, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createCondition: field {id}, operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE Customer.\"ID\" > ?",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "{id}",
            "type": "INTEGER"
        }
    },
    "Query.createCondition: fieldId (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE Customer.\"ID\" > ?",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "id",
            "formula": "null",
            "type": "null"
        }
    },
    "Query.createCondition: function TO_CHAR({id}), no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: function TO_CHAR({id}), no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: function TO_CHAR({id}), operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createCondition: function TO_CHAR({id}), operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE UPPER(TO_CHAR(Customer.\"ID\")) != ? OR TO_CHAR(Customer.\"ID\") IS NULL",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "TO_CHAR({id})",
            "type": "STRING"
        }
    },
    "Query.createCondition: function UPPER({entityid}), no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: function UPPER({entityid}), no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "Query.createCondition: function UPPER({entityid}), operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "Query.createCondition: function UPPER({entityid}), operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE UPPER(UPPER(Customer.entityid)) != ? OR UPPER(Customer.entityid) IS NULL",
        "assign": "accepted",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "UPPER({entityid})",
            "type": "STRING"
        }
    },
    "condition of query.create: comparison {id} > 0, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: comparison {id} > 0, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: comparison {id} > 0, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "condition of query.create: comparison {id} > 0, operator, type (control)": {
        "SuiteQL": "THROWS: YOUR_FORMULA_CONTAINS_A_SYNTAX_ERROR: Your formula contains a syntax error.",
        "create": "accepted",
        "run": "THROWS: YOUR_FORMULA_CONTAINS_A_SYNTAX_ERROR: Your formula contains a syntax error.",
        "the object holds": {
            "fieldId": "null",
            "formula": "{id} > 0",
            "type": "BOOLEAN"
        }
    },
    "condition of query.create: constant number, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: constant number, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: constant number, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "condition of query.create: constant number, operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE 1 = ?",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "1",
            "type": "INTEGER"
        }
    },
    "condition of query.create: constant string, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: constant string, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: constant string, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "condition of query.create: constant string, operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE 'SSV FORMULA' = ?",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "'ssv formula'",
            "type": "STRING"
        }
    },
    "condition of query.create: field {id}, no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: field {id}, no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: field {id}, operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "condition of query.create: field {id}, operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE Customer.\"ID\" > ?",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "{id}",
            "type": "INTEGER"
        }
    },
    "condition of query.create: fieldId (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE Customer.\"ID\" > ?",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "id",
            "formula": "null",
            "type": "null"
        }
    },
    "condition of query.create: function TO_CHAR({id}), no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: function TO_CHAR({id}), no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: function TO_CHAR({id}), operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "condition of query.create: function TO_CHAR({id}), operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE UPPER(TO_CHAR(Customer.\"ID\")) != ? OR TO_CHAR(Customer.\"ID\") IS NULL",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "TO_CHAR({id})",
            "type": "STRING"
        }
    },
    "condition of query.create: function UPPER({entityid}), no operator, no type": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: function UPPER({entityid}), no operator, type (control)": {
        "create": "THROWS: SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator"
    },
    "condition of query.create: function UPPER({entityid}), operator, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "condition of query.create: function UPPER({entityid}), operator, type (control)": {
        "SuiteQL": "SELECT BUILTIN_RESULT.TYPE_INTEGER(Customer.\"ID\") AS \"ID\" /*{id#RAW}*/ FROM Customer WHERE UPPER(UPPER(Customer.entityid)) != ? OR UPPER(Customer.entityid) IS NULL",
        "create": "accepted",
        "run": "ran",
        "the object holds": {
            "fieldId": "null",
            "formula": "UPPER({entityid})",
            "type": "STRING"
        }
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "next from": "none, every case ran",
    "sort of query.create, column options in `column`: constant number, no type": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: constant number, type (control)": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: constant string, no type": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: constant string, type (control)": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: field {id}, no type": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: field {id}, type (control)": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: fieldId (control)": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: function TO_CHAR({id}), no type": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: function TO_CHAR({id}), type (control)": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: function UPPER({entityid}), no type": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in `column`: function UPPER({entityid}), type (control)": {
        "create": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula"
    },
    "sort of query.create, column options in the object: constant number, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "sort of query.create, column options in the object: constant number, type (control)": {
        "SuiteQL": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "create": "accepted",
        "run": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "the object holds": {
            "fieldId": "null",
            "formula": "1",
            "type": "INTEGER"
        }
    },
    "sort of query.create, column options in the object: constant string, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "sort of query.create, column options in the object: constant string, type (control)": {
        "SuiteQL": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "create": "accepted",
        "run": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "the object holds": {
            "fieldId": "null",
            "formula": "'ssv formula'",
            "type": "STRING"
        }
    },
    "sort of query.create, column options in the object: field {id}, no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "sort of query.create, column options in the object: field {id}, type (control)": {
        "SuiteQL": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "create": "accepted",
        "run": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "the object holds": {
            "fieldId": "null",
            "formula": "{id}",
            "type": "INTEGER"
        }
    },
    "sort of query.create, column options in the object: fieldId (control)": {
        "SuiteQL": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "create": "accepted",
        "run": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "the object holds": {
            "fieldId": "id",
            "formula": "null",
            "type": "null"
        }
    },
    "sort of query.create, column options in the object: function TO_CHAR({id}), no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "sort of query.create, column options in the object: function TO_CHAR({id}), type (control)": {
        "SuiteQL": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "create": "accepted",
        "run": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "the object holds": {
            "fieldId": "null",
            "formula": "TO_CHAR({id})",
            "type": "STRING"
        }
    },
    "sort of query.create, column options in the object: function UPPER({entityid}), no type": {
        "create": "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null"
    },
    "sort of query.create, column options in the object: function UPPER({entityid}), type (control)": {
        "SuiteQL": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "create": "accepted",
        "run": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "the object holds": {
            "fieldId": "null",
            "formula": "UPPER({entityid})",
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
        "after": 4670,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

**A `formula` without a `type` throws `INVALID_FORMULA_TYPE: Invalid formula type: null` when the object is created.** It did so for every formula: a constant string, a constant number, `{id}`, `TO_CHAR({id})` and `UPPER({entityid})`, and in a condition also `{id} > 0`. It did so in `Query.createCondition`, `Component.createCondition`, the `condition` of `query.create`, `Query.createColumn`, and the `sort` of `query.create` with the options in the object itself. With their `type`, the first five were accepted as conditions and columns, and those queries ran.

So the tables on Oracle's pages for [`createCondition`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510780329.html) and [`createColumn`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510780373.html) are right ("required if options.formula is used"), and the text of both, which calls `options.type` optional, is wrong for these formulas. The [formulas page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1536750827.html) says a type "might be required if the return type cannot be determined automatically based on the formula": NetSuite did not determine it for any formula tested, not even a number or a field. The type definitions make `type` optional in the formula-only overload, "in case it is not determined correctly from the formula", which is wrong here too (C-062).

**A condition also needs an `operator`.** Without one, each formula threw `SSS_MISSING_REQD_ARGUMENT: Component.createCondition: Missing a required argument: operator`, with and without a `type`, in all three condition ways. The error comes before the one for the `type`. Oracle's table says `options.operator` is required. The type definitions have an overload with a `formula` and no `operator`, which NetSuite refused in every case (C-063).

**A comparison did not work as a formula.** `{id} > 0` with the type `BOOLEAN` and the operator `IS` was created, and then `toSuiteQL()` and the run both threw `YOUR_FORMULA_CONTAINS_A_SYNTAX_ERROR`. Only this comparison was tried, with one operator.

**The `sort` cases say something about creating only.** Neither shape gave a query that runs, not even with a `fieldId`:

- `sort: [{ column: { fieldId: "id" } }]` is refused: `NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula`. Every formula gave the same error, so this shape shows nothing about `type`. The error fits Oracle's [`query.create`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510275581.html) page, which says `createColumn` is called on each `sort` object.
- `sort: [{ fieldId: "id" }]` is created, and then `toSuiteQL()` and the run threw `UNEXPECTED_ERROR`. A formula with a `type` did the same. Without a `type` the creation failed, as above.

Which shape of a plain `sort` object runs, if any, was not looked for. The columns of these queries were a plain `fieldId`.

It ran in a RESTlet, on the customer query type. Every case ran (`next from` is "none"). [query-column-field-and-formula](query-column-field-and-formula.md) tested the `columns` of `query.create` and `Component.createColumn`, with the constant string only.

## Decision

C-062 is settled and C-061 covers more formulas. C-063 is new and settled: a condition needs an `operator`.

[`requireQueryOptions`](../../rules/requireQueryOptions.md) stays an `error` in `recommended` and reports what it did: a `createColumn` or `createCondition` call, or a column written inline in `query.create`, with a `formula` and no `type`. All of that is now verified for these formulas, and its comment and page cite this result.

It does not report two things that throw here: a condition with a `formula` and no `operator`, and a `formula` without a `type` in the `condition` or `sort` of `query.create`. Reporting them is left for a later change.

`query-condition-sort-formula-type.expect.json` holds this output, so a later run shows a change.
