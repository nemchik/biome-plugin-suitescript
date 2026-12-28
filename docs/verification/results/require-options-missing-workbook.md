# Of 97 calls without one required option in `N/dataset`, `N/datasetLink` and `N/workbook`, 73 are refused and 11 accepted

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-27
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/require-options-missing-workbook.js](../../../verification/probes/require-options-missing-workbook.js), run with `--param only=all`
- **Contradictions settled:** C-066 (with [require-options-missing-more](require-options-missing-more.md)), C-067, C-070; found C-071
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * Does a module function called without one of its required options throw (#347)?
 * `requireOptions` reports such a call as an error, on the word of the type
 * definitions. require-options-missing tested `N/format`, `N/render`, `N/url` and a
 * few functions of `N/record` and `N/search`. This is `N/dataset`, `N/datasetLink` and
 * `N/workbook`, whose functions mostly build objects out of each other.
 *
 * For each function: one call with all its required options (the control), then one
 * call per required option with only that one left out. A call that is accepted is as
 * much a result as an error: the rule would then report code that works. An error is
 * marked INCONCLUSIVE when the control fails with the same one, when it is a
 * permission error, or when a function is missing. A result is reported by its type
 * only, never its value.
 *
 * `--param only=all` runs every case. A module or a function, or how its name begins
 * (`N/record`, `N/workbook.createP`), runs only those, for a rerun when the time
 * budget skipped some.
 *
 * Nothing is saved, and the ids to load do not exist. `parts` says which of the
 * objects the calls are built from could not be made; a function that needs one of
 * them says its options were not built. The expression comes from a dataset column
 * where the runner's role can make one, else it is a constant, and `dataset used`
 * names the type of the dataset or says that a plain object stood in for it.
 *
 * Left out: `createDimensionSort`, `createMeasure`, `createMeasureSort` and
 * `loadWorkbook`, which the type definitions declare and the server does not have
 * (server-promise-members).
 *
 * No permission is declared, so it runs in the runner.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @timeout 120
 * @param only ^(all|N/[A-Za-z0-9/]+([.][A-Za-z0-9]+)?)$
 * @rule requireOptions
 */
define([], () => ({
    run({ only }) {
        const BUDGET_MS = 100000;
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
        const clean = (text) =>
            String(text)
                .replace(/https?:\/\/[^\s/]+/g, "<host>")
                .replace(/[\w.-]+\.netsuite\.com/gi, "<host>")
                .replace(/customrecord_\w+/gi, "<scratch type>")
                .replace(/\d{5,}/g, "<N>")
                .slice(0, 300);
        const failure = (e) => `THROWS: ${e?.name}: ${clean(e?.message)}`;

        // Each module is loaded when first used, so one that cannot load loses only its
        // cases, and a narrowed run loads only what it needs.
        const loaded = {};
        const notLoaded = {};
        result["modules not loaded"] = notLoaded;
        const load = (name, requireIt) => {
            notLoaded[name] = "neither callback ran before require returned";
            try {
                requireIt(
                    (module) => {
                        loaded[name] = module;
                        delete notLoaded[name];
                    },
                    (e) => {
                        notLoaded[name] = failure(e);
                    },
                );
            } catch (e) {
                notLoaded[name] = failure(e);
            }
        };
        const LOADERS = {
            "N/dataset": (ok, no) => require(["N/dataset"], ok, no),
            "N/datasetLink": (ok, no) => require(["N/datasetLink"], ok, no),
            "N/workbook": (ok, no) => require(["N/workbook"], ok, no),
        };
        const use = (name) => {
            if (!(name in loaded) && !(name in notLoaded))
                load(name, LOADERS[name]);
            if (!loaded[name]) throw new Error(`${name} did not load`);
            return loaded[name];
        };

        // The objects other calls need, each made once, when first asked for.
        const made = {};
        const parts = {};
        result.parts = parts;
        const part = (name) => {
            if (!(name in made)) {
                try {
                    made[name] = { value: PARTS[name]() };
                    parts[name] = "made";
                } catch (e) {
                    made[name] = { error: e };
                    parts[name] = failure(e);
                }
            }
            if (made[name].error) throw made[name].error;
            return made[name].value;
        };
        const wb = (fn, options) => use("N/workbook")[fn](options);
        const PARTS = {
            aspect: () => wb("createAspect", { measure: part("measure") }),
            axis: () => wb("createChartAxis", { title: "probe" }),
            category: () =>
                wb("createCategory", {
                    axis: part("axis"),
                    root: part("dimension"),
                }),
            column: () =>
                use("N/dataset").createColumn({
                    alias: "probe",
                    fieldId: "id",
                }),
            columnExpression: () =>
                part("dataset").getExpressionFromColumn({ alias: "probe" }),
            // The role may not see customers, so other types are tried, and last a plain
            // object with a dataset's members, which still shows a missing option by name.
            dataset: () => {
                for (const type of [
                    "customer",
                    "contact",
                    "transaction",
                    "currency",
                ]) {
                    try {
                        const dataset = use("N/dataset").create({
                            columns: [part("column")],
                            type,
                        });
                        result["dataset used"] = type;
                        return dataset;
                    } catch (e) {
                        parts[`dataset of ${type}`] = failure(e);
                    }
                }
                result["dataset used"] = "a plain object (stand-in)";
                return {
                    columns: [],
                    id: "custdataset_ssv_probe",
                    type: "customer",
                };
            },
            dimension: () =>
                wb("createDataDimension", { items: [part("item")] }),
            expression: () => {
                try {
                    return part("columnExpression");
                } catch {
                    return wb("createConstant", { constant: 1 });
                }
            },
            formatRule: () =>
                wb("createConditionalFormatRule", {
                    filter: part("tableFilter"),
                    style: part("style"),
                }),
            item: () =>
                wb("createDataDimensionItem", {
                    expression: part("expression"),
                }),
            itemSort: () =>
                wb("createSortByDataDimensionItem", {
                    item: part("item"),
                    sort: part("sort"),
                }),
            legend: () =>
                wb("createLegend", {
                    axes: [part("axis")],
                    root: part("dimension"),
                }),
            measure: () =>
                wb("createDataMeasure", {
                    aggregation: "COUNT",
                    expression: part("expression"),
                    label: "probe",
                }),
            measureSelector: () =>
                wb("createMeasureSelector", { measures: [part("measure")] }),
            pivotAxis: () => wb("createPivotAxis", { root: part("dimension") }),
            predicate: () => wb("createConstant", { constant: true }),
            selector: () =>
                wb("createDimensionSelector", { dimension: part("dimension") }),
            series: () => wb("createSeries", { aspects: [part("aspect")] }),
            sort: () => wb("createSort", { ascending: true }),
            style: () => wb("createStyle", { fontWeight: "BOLD" }),
            styleRule: () =>
                wb("createReportStyleRule", {
                    expression: part("predicate"),
                    style: part("style"),
                }),
            tableColumn: () =>
                wb("createTableColumn", {
                    datasetColumnAlias: "probe",
                    sort: part("sort"),
                }),
            tableFilter: () =>
                wb("createTableColumnFilter", {
                    operator: "ANY_OF",
                    values: ["1"],
                }),
            valueSelector: () =>
                wb("createMeasureValueSelector", {
                    columnSelector: part("selector"),
                    measureSelector: part("measureSelector"),
                    rowSelector: part("selector"),
                }),
        };
        const NO_WORKBOOK = "custworkbook_ssv_no_such";
        const NO_DATASET = "custdataset_ssv_no_such";

        // The module, the function, all its required options, and what differs from the
        // usual: `extra` options every call gets, `only` these options left out, or no control.
        const CASES = [
            ["N/dataset", "create", () => ({ type: "customer" })],
            [
                "N/dataset",
                "createCondition",
                () => ({ operator: "ANY_OF" }),
                { extra: () => ({ column: part("column"), values: [1] }) },
            ],
            ["N/dataset", "createJoin", () => ({ fieldId: "createdby" })],
            [
                "N/dataset",
                "createTranslation",
                () => ({
                    collection: "custcollection_ssv_no_such",
                    key: "PROBE",
                }),
            ],
            ["N/dataset", "describe", () => ({ id: NO_DATASET })],
            ["N/dataset", "listPaged", () => ({ pageSize: 10 })],
            ["N/dataset", "load", () => ({ id: NO_DATASET })],
            [
                "N/datasetLink",
                "create",
                () => ({
                    datasets: [part("dataset"), part("dataset")],
                    expressions: [[part("expression"), part("expression")]],
                    id: "ssv_probe",
                }),
            ],
            [
                "N/workbook",
                "createAspect",
                () => ({ measure: part("measure") }),
            ],
            [
                "N/workbook",
                "createCalculatedMeasure",
                () => ({ expression: part("expression") }),
                { extra: () => ({ label: "probe" }) },
            ],
            [
                "N/workbook",
                "createCategory",
                () => ({ axis: part("axis"), root: part("dimension") }),
            ],
            [
                "N/workbook",
                "createChart",
                () => ({
                    category: part("category"),
                    id: "ssv_probe",
                    legend: part("legend"),
                    name: "probe",
                    series: [part("series")],
                    type: "BAR",
                }),
                { extra: () => ({ dataset: part("dataset") }) },
            ],
            ["N/workbook", "createChartAxis", () => ({ title: "probe" })],
            [
                "N/workbook",
                "createConditionalFilter",
                () => ({
                    filteredNodesSelector: part("selector"),
                    measure: part("measure"),
                    otherAxisSelector: part("selector"),
                    predicate: part("predicate"),
                    row: true,
                }),
            ],
            [
                "N/workbook",
                "createConditionalFormat",
                () => ({ rules: [part("formatRule")] }),
            ],
            [
                "N/workbook",
                "createConditionalFormatRule",
                () => ({ filter: part("tableFilter"), style: part("style") }),
            ],
            ["N/workbook", "createConstant", () => ({ constant: 1 })],
            ["N/workbook", "createCurrency", () => ({ amount: 1, id: "USD" })],
            [
                "N/workbook",
                "createDataDimension",
                () => ({ items: [part("item")] }),
            ],
            [
                "N/workbook",
                "createDataDimensionItem",
                () => ({ expression: part("expression") }),
            ],
            [
                "N/workbook",
                "createDataMeasure",
                () => ({ aggregation: "COUNT", label: "probe" }),
                { extra: () => ({ expression: part("expression") }) },
            ],
            [
                "N/workbook",
                "createDimensionSelector",
                () => ({ dimension: part("dimension") }),
            ],
            [
                "N/workbook",
                "createDuration",
                () => ({ end: "DAYS", start: "DAYS" }),
            ],
            [
                "N/workbook",
                "createExpression",
                () => ({ functionId: "NOT" }),
                { extra: () => ({ parameters: { a: part("predicate") } }) },
            ],
            ["N/workbook", "createFieldContext", () => ({ name: "DISPLAY" })],
            ["N/workbook", "createFontSize", () => ({ size: 10, unit: "PX" })],
            [
                "N/workbook",
                "createLegend",
                () => ({ axes: [part("axis")], root: part("dimension") }),
            ],
            [
                "N/workbook",
                "createLimitingFilter",
                () => ({
                    filteredNodesSelector: part("selector"),
                    limit: 1,
                    row: true,
                    sortBys: [part("itemSort")],
                }),
            ],
            [
                "N/workbook",
                "createMeasureSelector",
                () => ({ measures: [part("measure")] }),
            ],
            [
                "N/workbook",
                "createMeasureValueSelector",
                () => ({
                    columnSelector: part("selector"),
                    measureSelector: part("measureSelector"),
                    rowSelector: part("selector"),
                }),
            ],
            [
                "N/workbook",
                "createPathSelector",
                () => ({ elements: [part("selector")] }),
            ],
            [
                "N/workbook",
                "createPivot",
                () => ({
                    columnAxis: part("pivotAxis"),
                    id: "ssv_probe",
                    name: "probe",
                    rowAxis: part("pivotAxis"),
                }),
                { extra: () => ({ dataset: part("dataset") }) },
            ],
            [
                "N/workbook",
                "createPivotAxis",
                () => ({ root: part("dimension") }),
            ],
            [
                "N/workbook",
                "createPositionPercent",
                () => ({ percentX: 1, percentY: 1 }),
            ],
            [
                "N/workbook",
                "createPositionUnits",
                () => ({ unit: "PX", x: 1, y: 1 }),
            ],
            [
                "N/workbook",
                "createPositionValues",
                () => ({ horizontal: "CENTER", vertical: "CENTER" }),
            ],
            ["N/workbook", "createRange", () => ({ end: "2", start: "1" })],
            [
                "N/workbook",
                "createReportStyle",
                () => ({
                    rules: [part("styleRule")],
                    selectors: [part("valueSelector")],
                }),
            ],
            [
                "N/workbook",
                "createReportStyleRule",
                () => ({ expression: part("predicate"), style: part("style") }),
            ],
            [
                "N/workbook",
                "createSection",
                () => ({ children: [part("dimension")] }),
            ],
            [
                "N/workbook",
                "createSeries",
                () => ({ aspects: [part("aspect")] }),
            ],
            ["N/workbook", "createSimpleRecordKey", () => ({ key: 1 })],
            [
                "N/workbook",
                "createSortByDataDimensionItem",
                () => ({ item: part("item"), sort: part("sort") }),
            ],
            [
                "N/workbook",
                "createSortByMeasure",
                () => ({
                    measure: part("measure"),
                    otherAxisSelector: part("selector"),
                    selector: part("selector"),
                    sort: part("sort"),
                }),
            ],
            [
                "N/workbook",
                "createSortDefinition",
                () => ({
                    selector: part("selector"),
                    sortBys: [part("itemSort")],
                }),
            ],
            [
                "N/workbook",
                "createTable",
                () => ({
                    columns: [part("tableColumn")],
                    dataset: part("dataset"),
                    id: "ssv_probe",
                    name: "probe",
                }),
            ],
            // It may take the alias or the id of a column, not both: the control tells.
            [
                "N/workbook",
                "createTableColumn",
                () => ({
                    datasetColumnAlias: "probe",
                    datasetColumnId: 1,
                    sort: part("sort"),
                }),
            ],
            [
                "N/workbook",
                "createTableColumnCondition",
                () => ({ operator: "AND" }),
                { extra: () => ({ filters: [part("tableFilter")] }) },
            ],
            [
                "N/workbook",
                "createTableColumnFilter",
                () => ({ operator: "ANY_OF" }),
                { extra: () => ({ values: ["1"] }) },
            ],
            [
                "N/workbook",
                "createTranslation",
                () => ({
                    collection: "custcollection_ssv_no_such",
                    key: "PROBE",
                }),
            ],
            ["N/workbook", "listPaged", () => ({ pageSize: 10 })],
            ["N/workbook", "load", () => ({ id: NO_WORKBOOK })],
        ];

        const describe = (value) =>
            value === null || value === undefined
                ? `accepted, returned ${value}`
                : `accepted, returned a value of type ${typeof value}`;
        const OUT_OF_TIME = "SKIPPED: out of time";
        const late = () => Date.now() - started > BUDGET_MS;
        // NetSuite can add keys to the object it is given (automation.md, lesson 40): pass a copy.
        const call = (module, fn, options) => {
            if (late()) return OUT_OF_TIME;
            try {
                return describe(use(module)[fn]({ ...options }));
            } catch (e) {
                return failure(e);
            }
        };
        /** Marks an error that does not show that the option left out is required. */
        const judge = (outcome, control) => {
            if (!outcome.startsWith("THROWS")) return outcome;
            let why;
            if (outcome === control)
                why = "the control fails with the same error";
            else if (/permission/i.test(outcome)) why = "a permission error";
            else if (/^THROWS: TypeError: .*is not a function/.test(outcome)) {
                why = "a function is missing";
            } else if (
                (control === undefined || control === OUT_OF_TIME) &&
                !outcome.includes("SSS_MISSING_REQD_ARGUMENT")
            ) {
                why = "no control to compare with";
            }
            return why ? `INCONCLUSIVE, ${why}: ${outcome}` : outcome;
        };
        let matched = 0;
        for (const [module, fn, build, how = {}] of CASES) {
            const name = `${module}.${fn}`;
            if (only !== "all" && !name.startsWith(only)) continue;
            matched += 1;
            if (late()) {
                result[name] = OUT_OF_TIME;
                continue;
            }
            const out = {};
            result[name] = out;
            let required;
            let extra;
            try {
                if (typeof use(module)[fn] !== "function") {
                    out.inconclusive = "the function does not exist here";
                    continue;
                }
                required = build();
                extra = how.extra?.() ?? {};
            } catch (e) {
                out.inconclusive = `options not built: ${failure(e)}`;
                continue;
            }
            let control;
            if (how.control !== false) {
                control = call(module, fn, { ...extra, ...required });
                out["all required options (control)"] = control;
            }
            for (const option of how.only ?? Object.keys(required)) {
                const { [option]: _left, ...rest } = required;
                const outcome = call(module, fn, { ...extra, ...rest });
                out[`without ${option}`] = judge(outcome, control);
            }
        }
        if (matched === 0) result.matched = "no function starts with that name";
        return result;
    },
}));
```

## Results

```json
{
    "N/dataset.create": {
        "all required options (control)": "THROWS: INVALID_SEARCH_TYPE: Invalid search type: customer",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: dataset.create: Missing a required argument: options.type"
    },
    "N/dataset.createCondition": {
        "all required options (control)": "accepted, returned a value of type object",
        "without operator": "THROWS: SSS_MISSING_REQD_ARGUMENT: dataset.createCondition: Missing a required argument: options.operator"
    },
    "N/dataset.createJoin": {
        "all required options (control)": "accepted, returned a value of type object",
        "without fieldId": "THROWS: SSS_MISSING_REQD_ARGUMENT: dataset.createJoin: Missing a required argument: options.fieldId"
    },
    "N/dataset.createTranslation": {
        "all required options (control)": "accepted, returned a value of type object",
        "without collection": "THROWS: SSS_MISSING_REQD_ARGUMENT: dataset.createTranslation: Missing a required argument: options.collection",
        "without key": "THROWS: SSS_MISSING_REQD_ARGUMENT: dataset.createTranslation: Missing a required argument: options.key"
    },
    "N/dataset.describe": {
        "all required options (control)": "THROWS: UNABLE_TO_LOAD_DATASET: Unable to load dataset 'custdataset_ssv_no_such'",
        "without id": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: id"
    },
    "N/dataset.listPaged": {
        "all required options (control)": "accepted, returned a value of type object",
        "without pageSize": "accepted, returned a value of type object"
    },
    "N/dataset.load": {
        "all required options (control)": "THROWS: UNABLE_TO_LOAD_DATASET: Unable to load dataset 'custdataset_ssv_no_such'",
        "without id": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: id"
    },
    "N/datasetLink.create": {
        "all required options (control)": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.datasets",
        "without datasets": "THROWS: SSS_MISSING_REQD_ARGUMENT: datasetLink.createDatasetLink: Missing a required argument: options.datasets",
        "without expressions": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.datasets",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: datasetLink.createDatasetLink: Missing a required argument: options"
    },
    "N/workbook.createAspect": {
        "all required options (control)": "accepted, returned a value of type object",
        "without measure": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createAspect: Missing a required argument: options.measure"
    },
    "N/workbook.createCalculatedMeasure": {
        "all required options (control)": "accepted, returned a value of type object",
        "without expression": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createCalculatedMeasure: Missing a required argument: options.expression"
    },
    "N/workbook.createCategory": {
        "all required options (control)": "accepted, returned a value of type object",
        "without axis": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createCategory: Missing a required argument: options.axis",
        "without root": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createCategory: Missing a required argument: options.root"
    },
    "N/workbook.createChart": {
        "all required options (control)": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset",
        "without category": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createChart: Missing a required argument: options.id",
        "without legend": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset",
        "without name": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createChart: Missing a required argument: options.name",
        "without series": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset",
        "without type": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset"
    },
    "N/workbook.createChartAxis": {
        "all required options (control)": "accepted, returned a value of type object",
        "without title": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createChartAxis: Missing a required argument: options.title"
    },
    "N/workbook.createConditionalFilter": {
        "all required options (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createConditionalFilter: Missing a required argument: options.rowSelector",
        "without filteredNodesSelector": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createConditionalFilter: Missing a required argument: options.rowSelector",
        "without measure": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createConditionalFilter: Missing a required argument: options.measure",
        "without otherAxisSelector": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createConditionalFilter: Missing a required argument: options.rowSelector",
        "without predicate": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createConditionalFilter: Missing a required argument: options.predicate",
        "without row": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createConditionalFilter: Missing a required argument: options.row"
    },
    "N/workbook.createConditionalFormat": {
        "all required options (control)": "accepted, returned a value of type object",
        "without rules": "THROWS: TypeError: Cannot read property 'length' of undefined"
    },
    "N/workbook.createConditionalFormatRule": {
        "all required options (control)": "accepted, returned a value of type object",
        "without filter": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createConditionalFormatRule: Missing a required argument: options.filter",
        "without style": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createConditionalFormatRule: Missing a required argument: options.style"
    },
    "N/workbook.createConstant": {
        "all required options (control)": "accepted, returned a value of type object",
        "without constant": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createConstant: Missing a required argument: type"
    },
    "N/workbook.createCurrency": {
        "all required options (control)": "accepted, returned a value of type object",
        "without amount": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createCurrency: Missing a required argument: options.amount",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createCurrency: Missing a required argument: options.id"
    },
    "N/workbook.createDataDimension": {
        "all required options (control)": "accepted, returned a value of type object",
        "without items": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createDataDimension: Missing a required argument: options.items"
    },
    "N/workbook.createDataDimensionItem": {
        "all required options (control)": "accepted, returned a value of type object",
        "without expression": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createDataDimensionItem: Missing a required argument: options.expression"
    },
    "N/workbook.createDataMeasure": {
        "all required options (control)": "accepted, returned a value of type object",
        "without aggregation": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createDataMeasure: Missing a required argument: options.aggregation",
        "without label": "accepted, returned a value of type object"
    },
    "N/workbook.createDimensionSelector": {
        "all required options (control)": "accepted, returned a value of type object",
        "without dimension": "accepted, returned a value of type object"
    },
    "N/workbook.createDuration": {
        "all required options (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createDuration: Missing a required argument: options.amount",
        "without end": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createDuration: Missing a required argument: options.amount",
        "without start": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createDuration: Missing a required argument: options.amount"
    },
    "N/workbook.createExpression": {
        "all required options (control)": "accepted, returned a value of type object",
        "without functionId": "THROWS: INVALID_EXPRESSION: Invalid expression: [object Object]"
    },
    "N/workbook.createFieldContext": {
        "all required options (control)": "accepted, returned a value of type object",
        "without name": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createFieldContext: Missing a required argument: options.name"
    },
    "N/workbook.createFontSize": {
        "all required options (control)": "accepted, returned a value of type object",
        "without size": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createFontSize: Missing a required argument: options.size",
        "without unit": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createFontSize: Missing a required argument: options.unit"
    },
    "N/workbook.createLegend": {
        "all required options (control)": "accepted, returned a value of type object",
        "without axes": "accepted, returned a value of type object",
        "without root": "accepted, returned a value of type object"
    },
    "N/workbook.createLimitingFilter": {
        "all required options (control)": "accepted, returned a value of type object",
        "without filteredNodesSelector": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createLimitingFilter: Missing a required argument: options.filteredNodesSelector",
        "without limit": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createLimitingFilter: Missing a required argument: options.limit",
        "without row": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createLimitingFilter: Missing a required argument: options.row",
        "without sortBys": "accepted, returned a value of type object"
    },
    "N/workbook.createMeasureSelector": {
        "all required options (control)": "accepted, returned a value of type object",
        "without measures": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createMeasureSelector: Missing a required argument: options.measures"
    },
    "N/workbook.createMeasureValueSelector": {
        "all required options (control)": "accepted, returned a value of type object",
        "without columnSelector": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createMeasureValueSelector: Missing a required argument: options.columnSelector",
        "without measureSelector": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createMeasureValueSelector: Missing a required argument: options.measureSelector",
        "without rowSelector": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createMeasureValueSelector: Missing a required argument: options.rowSelector"
    },
    "N/workbook.createPathSelector": {
        "all required options (control)": "accepted, returned a value of type object",
        "without elements": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPathSelector: Missing a required argument: options.elements"
    },
    "N/workbook.createPivot": {
        "all required options (control)": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset",
        "without columnAxis": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPivot: Missing a required argument: options.id",
        "without name": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPivot: Missing a required argument: options.name",
        "without rowAxis": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset"
    },
    "N/workbook.createPivotAxis": {
        "all required options (control)": "accepted, returned a value of type object",
        "without root": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPivotAxis: Missing a required argument: options.root"
    },
    "N/workbook.createPositionPercent": {
        "all required options (control)": "accepted, returned a value of type object",
        "without percentX": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPositionPercent: Missing a required argument: options.percentX",
        "without percentY": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPositionPercent: Missing a required argument: options.percentY"
    },
    "N/workbook.createPositionUnits": {
        "all required options (control)": "accepted, returned a value of type object",
        "without unit": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPositionUnits: Missing a required argument: options.unit",
        "without x": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPositionUnits: Missing a required argument: options.x",
        "without y": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPositionUnits: Missing a required argument: options.y"
    },
    "N/workbook.createPositionValues": {
        "all required options (control)": "accepted, returned a value of type object",
        "without horizontal": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPositionValues: Missing a required argument: options.horizontal",
        "without vertical": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createPositionValues: Missing a required argument: options.vertical"
    },
    "N/workbook.createRange": {
        "all required options (control)": "accepted, returned a value of type object",
        "without end": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createRange: Missing a required argument: options.end",
        "without start": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createRange: Missing a required argument: options.start"
    },
    "N/workbook.createReportStyle": {
        "all required options (control)": "accepted, returned a value of type object",
        "without rules": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createReportStyle: Missing a required argument: options.rules",
        "without selectors": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createReportStyle: Missing a required argument: options.selectors"
    },
    "N/workbook.createReportStyleRule": {
        "all required options (control)": "accepted, returned a value of type object",
        "without expression": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createReportStyleRule: Missing a required argument: options.expression",
        "without style": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createReportStyleRule: Missing a required argument: options.style"
    },
    "N/workbook.createSection": {
        "all required options (control)": "accepted, returned a value of type object",
        "without children": "accepted, returned a value of type object"
    },
    "N/workbook.createSeries": {
        "all required options (control)": "accepted, returned a value of type object",
        "without aspects": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createSeries: Missing a required argument: options.aspects"
    },
    "N/workbook.createSimpleRecordKey": {
        "all required options (control)": "accepted, returned a value of type object",
        "without key": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createRecordKey: Missing a required argument: options.key"
    },
    "N/workbook.createSortByDataDimensionItem": {
        "all required options (control)": "accepted, returned a value of type object",
        "without item": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createSortByDataDimensionItem: Missing a required argument: options.item",
        "without sort": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createSortByDataDimensionItem: Missing a required argument: options.sort"
    },
    "N/workbook.createSortByMeasure": {
        "all required options (control)": "accepted, returned a value of type object",
        "without measure": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createSortByMeasure: Missing a required argument: options.measure",
        "without otherAxisSelector": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createSortByMeasure: Missing a required argument: options.otherAxisSelector",
        "without selector": "accepted, returned a value of type object",
        "without sort": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createSortByMeasure: Missing a required argument: options.sort"
    },
    "N/workbook.createSortDefinition": {
        "all required options (control)": "accepted, returned a value of type object",
        "without selector": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createSortDefinition: Missing a required argument: options.selector",
        "without sortBys": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createSortDefinition: Missing a required argument: options.sortBys"
    },
    "N/workbook.createTable": {
        "all required options (control)": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset",
        "without columns": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset",
        "without dataset": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createTable: Missing a required argument: options.dataset",
        "without id": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.dataset",
        "without name": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createTable: Missing a required argument: options.name"
    },
    "N/workbook.createTableColumn": {
        "all required options (control)": "accepted, returned a value of type object",
        "without datasetColumnAlias": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createTableColumn: Missing a required argument: options.datasetColumnAlias",
        "without datasetColumnId": "accepted, returned a value of type object",
        "without sort": "accepted, returned a value of type object"
    },
    "N/workbook.createTableColumnCondition": {
        "all required options (control)": "accepted, returned a value of type object",
        "without operator": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createTableColumnCondition: Missing a required argument: options.operator"
    },
    "N/workbook.createTableColumnFilter": {
        "all required options (control)": "accepted, returned a value of type object",
        "without operator": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createTableColumnFilter: Missing a required argument: options.operator"
    },
    "N/workbook.createTranslation": {
        "all required options (control)": "accepted, returned a value of type object",
        "without collection": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createTranslation: Missing a required argument: options.collection",
        "without key": "THROWS: SSS_MISSING_REQD_ARGUMENT: workbook.createTranslation: Missing a required argument: options.key"
    },
    "N/workbook.listPaged": {
        "all required options (control)": "accepted, returned a value of type object",
        "without pageSize": "accepted, returned a value of type object"
    },
    "N/workbook.load": {
        "all required options (control)": "THROWS: UNABLE_TO_LOAD_WORKBOOK: Unable to load workbook: {1}",
        "without id": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: id"
    },
    "dataset used": "a plain object (stand-in)",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "modules not loaded": {},
    "parts": {
        "aspect": "made",
        "axis": "made",
        "category": "made",
        "column": "made",
        "columnExpression": "THROWS: TypeError: part(...).getExpressionFromColumn is not a function",
        "dataset": "made",
        "dataset of contact": "THROWS: INVALID_SEARCH_TYPE: Invalid search type: contact",
        "dataset of currency": "THROWS: INVALID_SEARCH_TYPE: Invalid search type: currency",
        "dataset of customer": "THROWS: INVALID_SEARCH_TYPE: Invalid search type: customer",
        "dataset of transaction": "THROWS: INVALID_SEARCH_TYPE: Invalid search type: transaction",
        "dimension": "made",
        "expression": "made",
        "formatRule": "made",
        "item": "made",
        "itemSort": "made",
        "legend": "made",
        "measure": "made",
        "measureSelector": "made",
        "pivotAxis": "made",
        "predicate": "made",
        "selector": "made",
        "series": "made",
        "sort": "made",
        "style": "made",
        "styleRule": "made",
        "tableColumn": "made",
        "tableFilter": "made",
        "valueSelector": "made"
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4930,
        "before": 5000
    }
}
```

## Explanation

Each option the type definitions require was left out once, for 52 functions of `N/dataset`, `N/datasetLink` and `N/workbook`: 97 calls.

| Result                                   | Calls |
| ---------------------------------------- | ----- |
| Refused with `SSS_MISSING_REQD_ARGUMENT` | 68    |
| Refused with another error               | 5     |
| Accepted                                 | 11    |
| Inconclusive                             | 13    |

### Accepted

Accepted means that the call returned. Whether the returned object works later was not tested here. [accepted-without-option-used-later](accepted-without-option-used-later.md) did for four: without `sortBys` the pivot throws when it runs; without `children`, `selector` or `dimension` it runs.

| Function                           | Option left out   | Oracle's page                                                                                               |
| ---------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------- |
| `dataset.listPaged`                | `pageSize`        | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_162853512391.html)         |
| `workbook.createDataMeasure`       | `label`           | [optional](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_162861945807.html)         |
| `workbook.createDimensionSelector` | `dimension`       | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051255354.html)         |
| `workbook.createLegend`            | `axes`            | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051403498.html)         |
| `workbook.createLegend`            | `root`            | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051403498.html)         |
| `workbook.createLimitingFilter`    | `sortBys`         | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051462385.html)         |
| `workbook.createSection`           | `children`        | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051755688.html)         |
| `workbook.createSortByMeasure`     | `selector`        | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_162886129949.html)         |
| `workbook.createTableColumn`       | `datasetColumnId` | [not in its table](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051899414.html) |
| `workbook.createTableColumn`       | `sort`            | [optional](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051899414.html)         |
| `workbook.listPaged`               | `pageSize`        | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_162887136327.html)         |

The type definitions require all eleven (C-066). `createTableColumn` without `datasetColumnAlias` was refused although it had a `datasetColumnId`, while Oracle's sample gives only an id, spelled `datasetColumId`.

Oracle's `createTableColumn` page also marks `conditionalFormats` "required". The type definitions do not have it, no call here gave it, and the control was accepted without it (C-070). They lack the page's optional `condition` too. [`noUnknownOptions`](../../rules/noUnknownOptions.md) reports both, which are false reports: NetSuite takes both ([workbook-table-column-options](workbook-table-column-options.md), C-071).

### Refused with another error

| Function                           | Option left out | Error                  | Control                   |
| ---------------------------------- | --------------- | ---------------------- | ------------------------- |
| `dataset.describe`                 | `id`            | `SSS_INVALID_TYPE_ARG` | `UNABLE_TO_LOAD_DATASET`  |
| `dataset.load`                     | `id`            | `SSS_INVALID_TYPE_ARG` | `UNABLE_TO_LOAD_DATASET`  |
| `workbook.createConditionalFormat` | `rules`         | `TypeError`            | accepted                  |
| `workbook.createExpression`        | `functionId`    | `INVALID_EXPRESSION`   | accepted                  |
| `workbook.load`                    | `id`            | `SSS_INVALID_TYPE_ARG` | `UNABLE_TO_LOAD_WORKBOOK` |

### Refused with `SSS_MISSING_REQD_ARGUMENT`

| Function                                 | Options, each left out alone                       |
| ---------------------------------------- | -------------------------------------------------- |
| `dataset.create`                         | `type`                                             |
| `dataset.createCondition`                | `operator`                                         |
| `dataset.createJoin`                     | `fieldId`                                          |
| `dataset.createTranslation`              | `collection`, `key`                                |
| `datasetLink.create`                     | `datasets`, `id`                                   |
| `workbook.createAspect`                  | `measure`                                          |
| `workbook.createCalculatedMeasure`       | `expression`                                       |
| `workbook.createCategory`                | `axis`, `root`                                     |
| `workbook.createChart`                   | `id`, `name`                                       |
| `workbook.createChartAxis`               | `title`                                            |
| `workbook.createConditionalFilter`       | `measure`, `predicate`, `row`                      |
| `workbook.createConditionalFormatRule`   | `filter`, `style`                                  |
| `workbook.createConstant`                | `constant`                                         |
| `workbook.createCurrency`                | `amount`, `id`                                     |
| `workbook.createDataDimension`           | `items`                                            |
| `workbook.createDataDimensionItem`       | `expression`                                       |
| `workbook.createDataMeasure`             | `aggregation`                                      |
| `workbook.createFieldContext`            | `name`                                             |
| `workbook.createFontSize`                | `size`, `unit`                                     |
| `workbook.createLimitingFilter`          | `filteredNodesSelector`, `limit`, `row`            |
| `workbook.createMeasureSelector`         | `measures`                                         |
| `workbook.createMeasureValueSelector`    | `columnSelector`, `measureSelector`, `rowSelector` |
| `workbook.createPathSelector`            | `elements`                                         |
| `workbook.createPivot`                   | `id`, `name`                                       |
| `workbook.createPivotAxis`               | `root`                                             |
| `workbook.createPositionPercent`         | `percentX`, `percentY`                             |
| `workbook.createPositionUnits`           | `unit`, `x`, `y`                                   |
| `workbook.createPositionValues`          | `horizontal`, `vertical`                           |
| `workbook.createRange`                   | `end`, `start`                                     |
| `workbook.createReportStyle`             | `rules`, `selectors`                               |
| `workbook.createReportStyleRule`         | `expression`, `style`                              |
| `workbook.createSeries`                  | `aspects`                                          |
| `workbook.createSimpleRecordKey`         | `key`                                              |
| `workbook.createSortByDataDimensionItem` | `item`, `sort`                                     |
| `workbook.createSortByMeasure`           | `measure`, `otherAxisSelector`, `sort`             |
| `workbook.createSortDefinition`          | `selector`, `sortBys`                              |
| `workbook.createTable`                   | `dataset`, `name`                                  |
| `workbook.createTableColumn`             | `datasetColumnAlias`                               |
| `workbook.createTableColumnCondition`    | `operator`                                         |
| `workbook.createTableColumnFilter`       | `operator`                                         |
| `workbook.createTranslation`             | `collection`, `key`                                |

The message names the option left out, except in two calls: `datasetLink.create` without `id` names `options`, and `workbook.createConstant` without `constant` names `type`.

### Inconclusive

In these the control failed with the same error, so they prove nothing about the option:

| Function                           | Options left out                             | Error, with and without the option |
| ---------------------------------- | -------------------------------------------- | ---------------------------------- |
| `datasetLink.create`               | `expressions`                                | `SSS_INVALID_TYPE_ARG`             |
| `workbook.createChart`             | `category`, `legend`, `series`, `type`       | `SSS_INVALID_TYPE_ARG`             |
| `workbook.createConditionalFilter` | `filteredNodesSelector`, `otherAxisSelector` | `SSS_MISSING_REQD_ARGUMENT`        |
| `workbook.createDuration`          | `end`, `start`                               | `SSS_MISSING_REQD_ARGUMENT`        |
| `workbook.createPivot`             | `columnAxis`, `rowAxis`                      | `SSS_INVALID_TYPE_ARG`             |
| `workbook.createTable`             | `columns`, `id`                              | `SSS_INVALID_TYPE_ARG`             |

For `datasetLink.create`, `createChart`, `createPivot` and `createTable` that error refuses the dataset. The probe could not create one (`dataset.create` threw `INVALID_SEARCH_TYPE` for all four record types tried), so a plain object stood in for it.

The stand-in has no `getExpressionFromColumn` (`columnExpression` in `parts`), so no expression came from a dataset column: every one given was made with `createConstant`. The results of the functions that take an expression, or an object built from one, hold for a constant only. Whether an expression from a column changes any of them was not tested.

### Two functions refuse a call with every documented option

The controls of two functions threw `SSS_MISSING_REQD_ARGUMENT` for an option that neither the type definitions nor Oracle's page has (C-067):

| Function                                                                                                                      | Given, all that both sources list                                           | Asked for             |
| ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------- |
| [`workbook.createConditionalFilter`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159050988221.html) | `filteredNodesSelector`, `measure`, `otherAxisSelector`, `predicate`, `row` | `options.rowSelector` |
| [`workbook.createDuration`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_0508035928.html)            | `start`, `end`                                                              | `options.amount`      |

Which options make either call succeed was not tested here, nor whether NetSuite reads the documented `filteredNodesSelector`, `otherAxisSelector`, `start` and `end` at all. Since then `createConditionalFilter` was accepted with `rowSelector`, `columnSelector`, `measure`, `predicate` and `row`, without the two documented selectors ([workbook-table-column-options](workbook-table-column-options.md)). `createDuration` is accepted with `amount` and `units` ([accepted-without-option-used-later](accepted-without-option-used-later.md)).

### Controls

42 of the 52 controls were accepted. The other 10 failed: the six named above, and `dataset.create`, which threw `INVALID_SEARCH_TYPE`, and `dataset.describe`, `dataset.load` and `workbook.load`, which name a made-up id.

It ran in a RESTlet, and every case ran. `require-options-missing-workbook.expect.json` holds the output of `--param only=all`; a run narrowed to one module or function differs from it.

## Decision

[`requireOptions`](../../rules/requireOptions.md) did not change with this page. It follows the type definitions, so today it reports all 97 calls:

- The eleven accepted ones are false reports, if the returned object works. Whether they become requirement gaps in `scripts/typings-gaps.ts`, as `params` of `url.format` did (C-056), is the maintainer's decision.
- The 73 refused ones are right.
- The 13 inconclusive ones prove nothing here. The two of `createConditionalFilter` are settled since: neither option is needed for the call to return when `rowSelector` and `columnSelector` are given ([workbook-table-column-options](workbook-table-column-options.md)). The other 11 stay unverified.
- It does not ask for `rowSelector` or `amount`, and [`noUnknownOptions`](../../rules/noUnknownOptions.md) reports both as options the functions do not take.

The rule's comment and its page still call these functions unverified; they are to be updated with a change to the rule.
