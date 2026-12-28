# A search column without `name` and a limiting filter without `sortBys` throw when they are used; a section without `children`, a measure sort without `selector` and a dimension selector without `dimension` do not

- **NetSuite version:** 2026.2
- **Account type:** sandbox (the "Execute SuiteScript 2.x Server Scripts as" preferences were not read in this check)
- **Date:** 2026-12-27
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: one Suitelet deployed with SDF, one request per case from a logged-in browser. Nothing was saved: the pivots and searches were built in memory and read at most three currencies
- **Script type:** Suitelet
- **Contradictions settled:** none new; more evidence on C-066 and C-067
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

[require-options-missing-more](require-options-missing-more.md) and [require-options-missing-workbook](require-options-missing-workbook.md) found options that the type definitions require and whose absence the call accepts (C-066). They did not use what the call returned. This page does, for five of them. `iv` of `crypto.createDecipher` is in [crypto-decipher-without-iv](crypto-decipher-without-iv.md).

## Test

```js
/**
 * Hand check: what an object made without one option does when it is used.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/crypto", "N/dataset", "N/encode", "N/search", "N/workbook"], (
    crypto,
    dataset,
    encode,
    search,
    workbook,
) => {
    const failure = (e) => "THROWS " + (e && e.name) + ": " + (e && e.message);
    const without = (options, name) => {
        const copy = { ...options };
        if (name) delete copy[name];
        return copy;
    };

    // The measure of the pivot cases, from the request: MAX of the id failed in every one.
    let measured = { aggregation: "MAX", field: "id" };

    // ---- a pivot on at most three currencies, built in memory and never saved ----
    const pivotCase = (what) => (at) => {
        const omit = (fn, option) => (what === fn ? option : "");
        at.step = "dataset";
        const idColumn = dataset.createColumn({ fieldId: "id", alias: "id" });
        const nameColumn = dataset.createColumn({
            fieldId: "name",
            alias: "name",
        });
        const rateColumn = dataset.createColumn({
            fieldId: "exchangerate",
            alias: "rate",
        });
        const data = dataset.create({
            type: "currency",
            columns: [idColumn, nameColumn, rateColumn],
            condition: dataset.createCondition({
                column: idColumn,
                operator: "ANY_OF",
                values: [1, 2, 3],
            }),
        });
        const nameOf = data.getExpressionFromColumn({ alias: "name" });

        at.step = "axes";
        const rowItem = workbook.createDataDimensionItem({
            label: "Name",
            expression: nameOf,
        });
        const rowDimension = workbook.createDataDimension({ items: [rowItem] });
        const rowRoot = workbook.createSection(
            without(
                { children: [rowDimension] },
                omit("section as the row root", "children"),
            ),
        );
        const measure = workbook.createDataMeasure({
            label: "Measure",
            expression: data.getExpressionFromColumn({ alias: measured.field }),
            aggregation: measured.aggregation,
        });
        const columnRoot = workbook.createSection(
            without(
                { children: [measure] },
                omit("section as the column root", "children"),
            ),
        );
        const sort = workbook.createSort({ ascending: false });

        at.step = "selectors";
        const rowDimensionSelector = workbook.createDimensionSelector(
            without(
                { dimension: rowDimension },
                /^dimension selector/.test(what) ? "dimension" : "",
            ),
        );
        const rowPath = workbook.createPathSelector({
            elements: [
                workbook.createDimensionSelector({ dimension: rowRoot }),
                rowDimensionSelector,
            ],
        });
        const columnSelector = workbook.createDimensionSelector({
            dimension: columnRoot,
        });
        const rowSelector = /path/.test(what) ? rowPath : rowDimensionSelector;

        at.step = "sorts and filters";
        const byItem = workbook.createSortByDataDimensionItem({
            item: rowItem,
            sort,
        });
        const sortDefinitions = [];
        if (/^sort by measure/.test(what)) {
            sortDefinitions.push(
                workbook.createSortDefinition({
                    selector: rowSelector,
                    sortBys: [
                        workbook.createSortByMeasure(
                            without(
                                {
                                    measure,
                                    otherAxisSelector: columnSelector,
                                    selector: rowSelector,
                                    sort,
                                },
                                /without/.test(what) ? "selector" : "",
                            ),
                        ),
                    ],
                }),
            );
        } else if (/sort definition/.test(what)) {
            sortDefinitions.push(
                workbook.createSortDefinition({
                    selector: rowSelector,
                    sortBys: [byItem],
                }),
            );
        }
        const aggregationFilters = [];
        if (/limiting filter/.test(what)) {
            aggregationFilters.push(
                workbook.createLimitingFilter(
                    without(
                        {
                            filteredNodesSelector: rowSelector,
                            limit: 1,
                            row: true,
                            sortBys: [byItem],
                        },
                        /without sortBys/.test(what) ? "sortBys" : "",
                    ),
                ),
            );
        }

        at.step = "pivot";
        const pivot = workbook.createPivot({
            id: "bpsev5",
            name: "bpsev5",
            dataset: data,
            rowAxis: workbook.createPivotAxis({
                root: rowRoot,
                sortDefinitions,
            }),
            columnAxis: workbook.createPivotAxis({ root: columnRoot }),
            aggregationFilters,
        });
        at.step = "workbook";
        const book = workbook.create({ name: "bpsev5", pivots: [pivot] });
        at.step = "runPivot";
        const rows = book.runPivot({ id: "bpsev5" });
        at.step = "reading the result";
        return rows.map((r) => ({
            row: r.row && r.row.itemValues ? "a currency" : "section",
            values: (r.measureValues || []).map((m) => m.value),
        }));
    };

    // ---- a search on at most three currencies ----
    const searchCase = (options, title) => (at) => {
        at.step = "createColumn";
        const column = search.createColumn({ ...options });
        at.step = "search.create";
        const made = search.create({
            type: "currency",
            filters: [["internalid", "anyof", "1", "2", "3"]],
            columns: title ? [{ name: "internalid" }, column] : [column],
        });
        at.step = "run";
        const found = made.run().getRange({ start: 0, end: 3 });
        at.step = "reading the result";
        return {
            results: found.length,
            values: found.map((r) => typeof r.getValue(column)),
        };
    };

    // ---- a decipher; the key's GUID is the one of Oracle's sample, which decrypts nothing here ----
    const decipherCase = (withIv) => (at) => {
        at.step = "createSecretKey";
        const key = crypto.createSecretKey({
            guid: "284CFB2D225B1D76FB94D150207E49DF",
            encoding: encode.Encoding.UTF_8,
        });
        const options = { algorithm: crypto.EncryptionAlg.AES, key };
        if (withIv) options.iv = "00000000000000000000000000000000";
        at.step = "createDecipher";
        const decipher = crypto.createDecipher(options);
        at.step = "update";
        decipher.update({
            input: "AAAAAAAAAAAAAAAAAAAAAA==",
            inputEncoding: encode.Encoding.BASE_64,
        });
        at.step = "final";
        return (
            "returned " +
            typeof decipher.final({ outputEncoding: encode.Encoding.UTF_8 })
        );
    };

    const duration = (options) => () => {
        const made = workbook.createDuration({ ...options });
        return { type: typeof made, json: JSON.stringify(made) };
    };

    const CASES = {
        "pivot (control)": pivotCase("control"),
        "section as the row root": pivotCase("section as the row root"),
        "section as the column root": pivotCase("section as the column root"),
        "sort definition (control)": pivotCase("sort definition"),
        "sort definition, path (control)": pivotCase("sort definition path"),
        "limiting filter (control)": pivotCase("limiting filter"),
        "limiting filter, path (control)": pivotCase("limiting filter path"),
        "limiting filter without sortBys": pivotCase(
            "limiting filter without sortBys",
        ),
        "limiting filter without sortBys, path": pivotCase(
            "limiting filter without sortBys, path",
        ),
        "dimension selector in a sort definition": pivotCase(
            "dimension selector: sort definition",
        ),
        "dimension selector in a limiting filter": pivotCase(
            "dimension selector: limiting filter",
        ),
        "sort by measure (control)": pivotCase("sort by measure"),
        "sort by measure, path (control)": pivotCase("sort by measure path"),
        "sort by measure without selector": pivotCase(
            "sort by measure without selector",
        ),
        "sort by measure without selector, path": pivotCase(
            "sort by measure without selector, path",
        ),
        "column with name (control)": searchCase({ name: "name" }),
        "column without name, no options": searchCase({}),
        "column without name, label": searchCase({ label: "x" }),
        "column without name, label, beside a good column": searchCase(
            { label: "x" },
            true,
        ),
        "formula column with name (control)": searchCase({
            name: "formulanumeric",
            formula: "1",
        }),
        "column without name, formula": searchCase({ formula: "1" }),
        "column without name, summary": searchCase({ summary: "COUNT" }),
        "decipher with iv, no usable key": decipherCase(true),
        "decipher without iv, no usable key": decipherCase(false),
        "duration {}": duration({}),
        "duration amount": duration({ amount: 1 }),
        "duration amount, units DAYS": duration({ amount: 1, units: "DAYS" }),
        "duration amount, unit DAYS": duration({ amount: 1, unit: "DAYS" }),
        "duration amount, units invented": duration({ amount: 1, units: "NO" }),
        "duration amount, units a TemporalUnit": () =>
            duration({ amount: 1, units: workbook.TemporalUnit.MONTHS })(),
        "duration amount a string": duration({ amount: "1", units: "DAYS" }),
        "duration amount, start and end": duration({
            amount: 1,
            start: "DAYS",
            end: "MONTHS",
        }),
        "duration units only": duration({ units: "DAYS" }),
    };
    return {
        // One case per request, so each has its own governance. No name: the list of cases.
        onRequest(context) {
            const { name, aggregation, field } = context.request.parameters;
            measured = {
                aggregation: aggregation || "MAX",
                field: field || "id",
            };
            const at = { step: "start" };
            let out;
            if (!CASES[name]) out = Object.keys(CASES);
            else {
                try {
                    out = CASES[name](at);
                } catch (e) {
                    out = "at " + at.step + ": " + failure(e);
                }
            }
            context.response.write(JSON.stringify(out));
        },
    };
});
```

The pivot cases ran with `aggregation=SUM&field=rate`. The first run used `MAX` of the internal id, and then the pivot with nothing left out threw `UNEXPECTED_ERROR` at `runPivot` too, so that run says nothing about the options.

## Results

**Search column** (`search.create` on currencies, then `run().getRange()`):

| Options of `createColumn`                            | Result                                                   |
| ---------------------------------------------------- | -------------------------------------------------------- |
| `{ name: "name" }` (control)                         | 3 results                                                |
| `{ name: "formulanumeric", formula: "1" }` (control) | 3 results                                                |
| `{}`                                                 | `SSS_INVALID_SRCH_COL` when the search runs              |
| `{ label: "x" }`, alone or beside a good column      | `SSS_INVALID_SRCH_COL` when the search runs              |
| `{ formula: "1" }`                                   | `SSS_INVALID_SRCH_COL` when the search runs              |
| `{ summary: "COUNT" }`                               | `SSS_MISSING_REQD_ARGUMENT` for `name` at `createColumn` |

**Pivot.** The rows are the total and the three currencies, with the sum of the exchange rate:

| Case                                                                             | Rows returned                                  |
| -------------------------------------------------------------------------------- | ---------------------------------------------- |
| control                                                                          | 2.97615; 1, 0.69695, 1.2792                    |
| `createSection` without `children` as the row root                               | 2.97615 only                                   |
| `createSection` without `children` as the column root                            | the total and three currencies, without values |
| `createSortByMeasure` with `selector`, path selector in the definition (control) | 2.97615; 1.2792, 1, 0.69695 (sorted)           |
| the same without `selector`                                                      | 2.97615; 1.2792, 1, 0.69695 (sorted)           |
| `createLimitingFilter` with `sortBys` and a limit of 1, path selector (control)  | 1; 1 (one currency)                            |
| the same without `sortBys`                                                       | `UNEXPECTED_ERROR` at `runPivot`               |
| the same without `sortBys`, dimension selector instead of the path               | `UNEXPECTED_ERROR` at `runPivot`               |
| `createDimensionSelector` without `dimension`, in the limiting filter            | 1; 1 (one currency)                            |
| `createDimensionSelector` without `dimension`, in a sort definition              | as the control                                 |

With a selector of the row dimension on its own, not in a path, the sort and the limit had no effect in the controls. So the sort case for `dimension` shows only that nothing throws. In the limiting filter the selector without `dimension` did limit the pivot, as the path selector does and the same selector with `dimension` does not.

**`workbook.createDuration`:**

| Options                                                                    | Result                                           |
| -------------------------------------------------------------------------- | ------------------------------------------------ |
| `{ amount: 1, units: "DAYS" }`, or `units` from `workbook.TemporalUnit`    | accepted                                         |
| `{ amount: 1 }`, with `unit` instead of `units`, or with `start` and `end` | `SSS_MISSING_REQD_ARGUMENT` for `options.units`  |
| `{}` or `{ units: "DAYS" }`                                                | `SSS_MISSING_REQD_ARGUMENT` for `options.amount` |
| `{ amount: 1, units: "NO" }`                                               | `INVALID_TEMPORAL_UNIT`                          |
| `{ amount: "1", units: "DAYS" }`                                           | `SSS_INVALID_TYPE_ARG` for `options.amount`      |

The cases for `createDecipher` in this Suitelet had no usable key and prove nothing.

## Explanation

- **Needed later:** `name` of `search.createColumn` (the search cannot run) and `sortBys` of `createLimitingFilter` (the pivot cannot run).
- **Do not throw later:** without `children`, `createSection` gives an axis with only its total, so the pivot runs but has no rows, or no values, below it. Without `selector`, `createSortByMeasure` sorted as the control did. Without `dimension`, `createDimensionSelector` works in a limiting filter, with another result than the same selector with `dimension`.
- **`createDuration`** needs `amount` and `units`, which neither the type definitions nor Oracle's page has. `start` and `end` do not replace them.

Not tested: charts (so `axes` and `root` of `createLegend` stay open), a saved workbook, larger pivots, and a `createDuration` result in a filter.

## Decision

No rule was changed with this page. [`requireOptions`](../../rules/requireOptions.md) is right to report a missing `name` and `sortBys`, although the call itself returns. For `children`, `selector` and `dimension` it says that an option is required, and the pivots here ran without it. For `createDuration` it asks for `start` and `end`, and [`noUnknownOptions`](../../rules/noUnknownOptions.md) reports `amount` and `units`; both are false on a call that works. Whether the rules change is the maintainer's decision.

## Cleanup

The Suitelet, its deployment and its file were deleted, and a SuiteQL query found none of them.
