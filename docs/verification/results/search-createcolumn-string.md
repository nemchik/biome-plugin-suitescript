# `search.createColumn` with a field id in place of its options object

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/search-createcolumn-string.js](../../../verification/probes/search-createcolumn-string.js)
- **Contradictions settled:** C-044
- **Issue:** [#237](https://github.com/nemchik/biome-plugin-suitescript/issues/237), [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)
- **Type definitions repo:** [search-create-columns-shape](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/search-create-columns-shape.md): string columns in `search.create` become Column objects (2026.2); it did not test `createColumn` with a string

`noPositionalOptions` reports `search.createColumn('fieldid')` as `error`. No Oracle source documents the string form for `createColumn`; the upgrade skill says SuiteScript 2.1 uses options objects and that "positional parameters don't work" (C-044). The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0 with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1.

## Test

```js
/**
 * Does `search.createColumn` accept a bare field id (`createColumn('entityid')`)
 * in place of its options object, and does a search built from such columns
 * return what the options form returns? `noPositionalOptions` reports the
 * string form as `error`.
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
 *   properties", with `record.load('customer', 456)` as "WRONG -- positional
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
            describe(search.createColumn("formulatext"), {
                name: "formulatext",
            }),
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
            "row count": rowsOf([
                sortColumn(),
                search.createColumn("formulatext"),
            ]).length,
        }));
        return result;
    },
}));
```

## Results

```json
{
    "createColumn('email')": {
        "JSON matches options form": true,
        "join": "null",
        "name": "email",
        "type": "object"
    },
    "createColumn('email', 'salesrep') join": "salesrep",
    "createColumn('entityid')": {
        "JSON matches options form": true,
        "join": "null",
        "name": "entityid",
        "type": "object"
    },
    "createColumn('formulatext')": {
        "JSON matches options form": true,
        "join": "null",
        "name": "formulatext",
        "type": "object"
    },
    "search: createColumn('formulatext')": {
        "row count": 5
    },
    "search: string columns vs options columns": {
        "row counts": [5, 5],
        "values equal": true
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
        "after": 4970,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Every string form worked. `createColumn('entityid')`, `createColumn('email')` and `createColumn('formulatext')` each returned a column object whose JSON is the same as the one the options form (`{ name: ... }`) builds, with no join. A second argument is read as the join, as SuiteScript 1.0's `nlobjSearchColumn(name, join)` did: `createColumn('email', 'salesrep')` has join `salesrep`. A customer search with string-built columns returned the same five rows and the same values as one with options-built columns, and a search with `createColumn('formulatext')` ran.

So the upgrade skill's claim that "positional parameters don't work" is false for `search.createColumn` (it is an example about `record.load`, and is not tested here for other methods). Oracle's method page and the type definitions are not wrong, only silent: they document the options object, the form both recommend. The skill's recommendation, use a single options object in SuiteScript 2.1, is advice, not a platform claim, and a verification does not override it ([Verified facts](../../rule-priority.md#verified-facts)).

## Decision

- `noPositionalOptions` no longer reports a string literal passed to `search.createColumn` (it stays `error` for every other literal first argument, which the verification does not cover).
- A new rule, `preferCreateColumnOptions`, reports `search.createColumn` with a string or template first argument, or with more than one argument, as `warn` in `all`: the code works, but the upgrade skill (Tier 1) recommends the options object, without a "must" (ADR 0013, docs/rule-priority.md). It is a separate rule because a rule has one level ([ADR 0002](../../adr/0002-options-are-separate-rules.md)): `noPositionalOptions` keeps `error` where a positional call does fail. Later (2.0, #315): the rule, now `noPositionalCreateColumn`, moves to `recommended`, because positional parameters are one of the skill's validation checks.
- C-044 records the skill's claim against this result.
