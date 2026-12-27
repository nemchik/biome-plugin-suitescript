/**
 * Does a module function called without one of its required options throw (#347)?
 * `requireOptions` reports such a call as an error, on the word of the type
 * definitions. require-options-missing tested `N/format`, `N/render`, `N/url` and a
 * few functions of `N/record` and `N/search`. This is `N/dataset`, `N/datasetLink` and
 * `N/workbook`, whose functions mostly build objects out of each other.
 *
 * For each function: one call with all its required options (the control), then one
 * call per required option with only that one left out. A call that is accepted is as
 * much a result as an error: the rule would then report code that works. A case
 * whose control ends in the same error as the call without the option settles
 * nothing. A result is reported by its type only, never its value.
 *
 * Nothing is saved, and the ids to load do not exist. `parts` says which of the
 * objects the calls are built from could not be made; a function that needs one of
 * them reports `options not built`. The expression comes from a dataset column where
 * the runner's role can make one, else it is a constant.
 *
 * No permission is declared, so it runs in the runner.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @timeout 120
 * @rule requireOptions
 */
define([], () => ({
  run() {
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

    // Each module is loaded on its own, so one that cannot load loses only its cases.
    const m = {};
    const notLoaded = {};
    result["modules not loaded"] = notLoaded;
    const load = (name, requireIt) => {
      notLoaded[name] = "neither callback ran before require returned";
      try {
        requireIt(
          (module) => {
            m[name] = module;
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
    load("N/dataset", (ok, no) => require(["N/dataset"], ok, no));
    load("N/datasetLink", (ok, no) => require(["N/datasetLink"], ok, no));
    load("N/workbook", (ok, no) => require(["N/workbook"], ok, no));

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
    const wb = (fn, options) => m["N/workbook"][fn](options);
    const PARTS = {
      aspect: () => wb("createAspect", { measure: part("measure") }),
      axis: () => wb("createChartAxis", { title: "probe" }),
      category: () =>
        wb("createCategory", { axis: part("axis"), root: part("dimension") }),
      columnExpression: () =>
        part("dataset").getExpressionFromColumn({ alias: "probe" }),
      dataset: () =>
        m["N/dataset"].create({
          columns: [
            m["N/dataset"].createColumn({ alias: "probe", fieldId: "id" }),
          ],
          type: "customer",
        }),
      dimension: () => wb("createDataDimension", { items: [part("item")] }),
      dimensionSort: () =>
        wb("createDimensionSort", { item: part("item"), sort: part("sort") }),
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
        wb("createDataDimensionItem", { expression: part("expression") }),
      legend: () =>
        wb("createLegend", { axes: [part("axis")], root: part("dimension") }),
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
        wb("createTableColumnFilter", { operator: "ANY_OF", values: ["1"] }),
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
        {
          extra: () => ({
            column: m["N/dataset"].createColumn({
              alias: "probe",
              fieldId: "id",
            }),
            values: [1],
          }),
        },
      ],
      ["N/dataset", "createJoin", () => ({ fieldId: "createdby" })],
      [
        "N/dataset",
        "createTranslation",
        () => ({ collection: "custcollection_ssv_no_such", key: "PROBE" }),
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
      ["N/workbook", "createAspect", () => ({ measure: part("measure") })],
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
      ["N/workbook", "createDataDimension", () => ({ items: [part("item")] })],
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
        "createDimensionSort",
        () => ({ item: part("item"), sort: part("sort") }),
      ],
      ["N/workbook", "createDuration", () => ({ end: "DAYS", start: "DAYS" })],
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
          sortBys: [part("dimensionSort")],
        }),
      ],
      [
        "N/workbook",
        "createMeasure",
        () => ({ label: "probe" }),
        {
          extra: () => ({
            aggregation: "COUNT",
            expression: part("expression"),
          }),
        },
      ],
      [
        "N/workbook",
        "createMeasureSelector",
        () => ({ measures: [part("measure")] }),
      ],
      [
        "N/workbook",
        "createMeasureSort",
        () => ({
          measure: part("measure"),
          otherAxisSelector: part("selector"),
          selector: part("selector"),
          sort: part("sort"),
        }),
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
      ["N/workbook", "createPivotAxis", () => ({ root: part("dimension") })],
      [
        "N/workbook",
        "createPositionPercent",
        () => ({ percentX: 1, percentY: 1 }),
      ],
      ["N/workbook", "createPositionUnits", () => ({ unit: "PX", x: 1, y: 1 })],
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
      ["N/workbook", "createSeries", () => ({ aspects: [part("aspect")] })],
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
          sortBys: [part("dimensionSort")],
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
        () => ({ collection: "custcollection_ssv_no_such", key: "PROBE" }),
      ],
      ["N/workbook", "listPaged", () => ({ pageSize: 10 })],
      ["N/workbook", "load", () => ({ id: NO_WORKBOOK })],
      ["N/workbook", "loadWorkbook", () => ({ id: NO_WORKBOOK })],
    ];

    const describe = (value) =>
      value === null || value === undefined
        ? `accepted, returned ${value}`
        : `accepted, returned a value of type ${typeof value}`;
    // NetSuite can add keys to the object it is given (automation.md, lesson 40): pass a copy.
    const call = (module, fn, options) => {
      if (Date.now() - started > BUDGET_MS) return "SKIPPED: out of time";
      try {
        return describe(m[module][fn]({ ...options }));
      } catch (e) {
        return failure(e);
      }
    };
    for (const [module, fn, build, how = {}] of CASES) {
      const out = {};
      result[`${module}.${fn}`] = out;
      if (!m[module]) {
        out.skipped = "the module did not load";
        continue;
      }
      let required;
      let extra;
      try {
        required = build();
        extra = how.extra?.() ?? {};
      } catch (e) {
        out["options not built"] = failure(e);
        continue;
      }
      if (how.control !== false) {
        out["all required options (control)"] = call(module, fn, {
          ...extra,
          ...required,
        });
      }
      for (const option of how.only ?? Object.keys(required)) {
        const { [option]: _left, ...rest } = required;
        out[`without ${option}`] = call(module, fn, { ...extra, ...rest });
      }
    }
    return result;
  },
}));
