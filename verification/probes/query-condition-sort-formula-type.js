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
      "condition of query.create": inCreate((condition) => ({ condition })),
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
        String(q.toSuiteQL().query).replace(/\s+/g, " ").trim().slice(0, 400),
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
        ask(`${key}, operator, no type`, target, { formula, operator, values });
        ask(`${key}, operator, type (control)`, target, options);
        ask(`${key}, no operator, no type`, target, { formula });
        ask(`${key}, no operator, type (control)`, target, { formula, type });
      }
    }
    for (const [way, target] of Object.entries(OTHER_WAYS)) {
      ask(`${way}: fieldId (control)`, target, FIELD);
      for (const [name, { formula, type }] of Object.entries(FORMULAS)) {
        ask(`${way}: ${name}, no type`, target, { formula });
        ask(`${way}: ${name}, type (control)`, target, { formula, type });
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
      return isColumn ? `ran, first value: ${kind(row.values[0])}` : "ran";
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
