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
        step(out, "SuiteQL", () => String(q.toSuiteQL().query).slice(0, 300));
        step(out, "run", () => firstValue(q));
      }
    }
    return result;
  },
}));
