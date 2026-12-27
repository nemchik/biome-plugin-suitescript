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
      if (!(name in loaded) && !(name in notLoaded)) load(name, LOADERS[name]);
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
        wb("createCategory", { axis: part("axis"), root: part("dimension") }),
      column: () =>
        use("N/dataset").createColumn({ alias: "probe", fieldId: "id" }),
      columnExpression: () =>
        part("dataset").getExpressionFromColumn({ alias: "probe" }),
      // The role may not see customers, so other types are tried, and last a plain
      // object with a dataset's members, which still shows a missing option by name.
      dataset: () => {
        for (const type of ["customer", "contact", "transaction", "currency"]) {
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
        return { columns: [], id: "custdataset_ssv_probe", type: "customer" };
      },
      dimension: () => wb("createDataDimension", { items: [part("item")] }),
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
      itemSort: () =>
        wb("createSortByDataDimensionItem", {
          item: part("item"),
          sort: part("sort"),
        }),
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
        { extra: () => ({ column: part("column"), values: [1] }) },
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
        () => ({ selector: part("selector"), sortBys: [part("itemSort")] }),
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
      if (outcome === control) why = "the control fails with the same error";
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
