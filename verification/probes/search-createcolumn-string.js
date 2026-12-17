/**
 * Does `search.createColumn` accept a bare field id (`createColumn('entityid')`)
 * in place of its options object, and does a search built from such columns
 * return what the options form returns? `noPositionalOptions` reports the
 * string form as `error`; a legacy codebase dry run (#237) met it 27 times.
 *
 * What the sources say (read in full, 2026-12-16):
 * - Oracle help, search.createColumn(options) (section_4345776927): "The
 *   options parameter is a JavaScript object", `options.name` required; the
 *   only sample passes an object. It says nothing of a string argument.
 * - Oracle help, search.create(options) (section_4345171487): `options.columns`
 *   is "search.Column | search.Column[] | Object | Object[] | string |
 *   string[]", so a bare field id is documented there, not for createColumn.
 * - Type definitions (@hitc/netsuite-types 2026.2.11, N/search.d.ts):
 *   `createColumn(options: CreateSearchColumnOptions): Column`, no string
 *   overload; `SearchCreateOptions.columns` is `(Column | string)[]`.
 * - Upgrade skill, references/breaking-changes.md, "2. Options Objects vs
 *   Positional Parameters": "SS2.1 uses a single options object with named
 *   properties", with `record.load('customer', 456)` as "WRONG — positional
 *   parameters don't work". It does not name createColumn. Every createColumn
 *   call in the skills passes an object; none recommends for or against a
 *   string.
 * - The type definitions repository's search-create-columns-shape result shows
 *   that string columns in `search.create` become Column objects; it does not
 *   test createColumn with a string.
 *
 * Runs on customers (LIST_CUSTJOB VIEW), sorted by internal id, five rows. It
 * returns types, the column's own name and join, row counts and whether the
 * two forms' values are equal, never a field value or an id.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noPositionalOptions
 * @permission LIST_CUSTJOB VIEW
 */
define(["N/search"], (search) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    const describe = (column, options) => ({
      "JSON matches options form": (() => {
        try {
          return (
            JSON.stringify(column) ===
            JSON.stringify(search.createColumn(options))
          );
        } catch (e) {
          return `THROWS: ${e.name}: ${e.message}`;
        }
      })(),
      join: String(column?.join),
      name: String(column?.name),
      type: column === null ? "null" : typeof column,
    });
    t("createColumn('entityid')", () =>
      describe(search.createColumn("entityid"), { name: "entityid" }),
    );
    t("createColumn('email')", () =>
      describe(search.createColumn("email"), { name: "email" }),
    );
    // SuiteScript 1.0's nlobjSearchColumn(name, join): is a second positional
    // argument read as the join?
    t(
      "createColumn('email', 'salesrep') join",
      () => search.createColumn("email", "salesrep").join ?? "undefined",
    );
    t("createColumn('formulatext')", () =>
      describe(search.createColumn("formulatext"), { name: "formulatext" }),
    );

    const rowsOf = (columns) =>
      search
        .create({ columns, type: search.Type?.CUSTOMER ?? "customer" })
        .run()
        .getRange({ end: 5, start: 0 });
    const sortColumn = () =>
      search.createColumn({ name: "internalid", sort: search.Sort.ASC });
    t("search: string columns vs options columns", () => {
      const stringColumns = [
        sortColumn(),
        search.createColumn("entityid"),
        search.createColumn("email"),
      ];
      const optionColumns = [
        sortColumn(),
        search.createColumn({ name: "entityid" }),
        search.createColumn({ name: "email" }),
      ];
      const a = rowsOf(stringColumns);
      const b = rowsOf(optionColumns);
      const values = (rows, columns) =>
        rows.map((row) => columns.map((c) => row.getValue(c)));
      return {
        "row counts": [a.length, b.length],
        "values equal":
          JSON.stringify(values(a, stringColumns)) ===
          JSON.stringify(values(b, optionColumns)),
      };
    });
    t("search: createColumn('formulatext')", () => ({
      "row count": rowsOf([sortColumn(), search.createColumn("formulatext")])
        .length,
    }));
    return result;
  },
}));
