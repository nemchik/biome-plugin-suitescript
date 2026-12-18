/**
 * Do the module members Oracle documents and the type definitions lack exist
 * at run time? #110's audit added them as member gaps in
 * scripts/typings-gaps.ts, each unverified: `util.isAsyncFunction` (C-009),
 * five methods (C-031) and the enums (C-032). For each it reports `typeof`,
 * and for an object the number of its keys, never a value.
 *
 * Each module is loaded with its own `require` call inside `run()`, never as a
 * `define` dependency: a module the account does not enable (`N/llm`,
 * `N/machineTranslation`, the recognition task module) could otherwise stop
 * the whole host from loading. The server `require` is expected to call back
 * before it returns; a module whose callback has not run is reported as such
 * rather than awaited.
 *
 * A writing probe only because several of these modules are classified as writing
 * (package guide, Modules); the probe only reads properties and calls
 * nothing.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @contradiction C-009
 * @contradiction C-031
 * @contradiction C-032
 */
define([], () => ({
  run() {
    const result = {};
    try {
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
    } catch (e) {
      result.engine = `THROWS: ${e.name}: ${e.message}`;
    }
    const describe = (module, name) => {
      try {
        const value = module[name];
        if (value !== null && typeof value === "object") {
          return `object, ${Object.keys(value).length} keys`;
        }
        return typeof value;
      } catch (e) {
        return `THROWS: ${e.name}: ${e.message}`;
      }
    };
    // Runs one require and reports the members, or why it could not.
    const check = (label, names, load) => {
      const out = { loaded: "neither, before require returned" };
      try {
        load(
          (module) => {
            out.loaded = "success";
            for (const name of names) out[name] = describe(module, name);
          },
          (e) => {
            out.loaded = `error: ${e?.name}: ${e?.message}`;
          },
        );
      } catch (e) {
        out.loaded = `THROWS: ${e.name}: ${e.message}`;
      }
      result[label] = out;
    };

    check("N/util", ["isAsyncFunction"], (ok, fail) =>
      require(["N/util"], ok, fail),
    );
    check("N/action", ["getBulkStatus"], (ok, fail) =>
      require(["N/action"], ok, fail),
    );
    check("N/certificateControl", ["lock", "unlock"], (ok, fail) =>
      require(["N/certificateControl"], ok, fail),
    );
    check("N/keyControl", ["lock", "unlock"], (ok, fail) =>
      require(["N/keyControl"], ok, fail),
    );
    check("N/https", ["HashAlg"], (ok, fail) => require(["N/https"], ok, fail));
    check(
      "N/llm",
      [
        "ChatRole",
        "EmbedModelFamily",
        "ModelFamily",
        "ReRankModelFamily",
        "ReasoningEffort",
        "SafetyMode",
        "ToolParameterType",
        "Truncate",
      ],
      (ok, fail) => require(["N/llm"], ok, fail),
    );
    check("N/machineTranslation", ["Language"], (ok, fail) =>
      require(["N/machineTranslation"], ok, fail),
    );
    check(
      "N/query",
      ["PeriodAdjustment", "PeriodCode", "PeriodType"],
      (ok, fail) => require(["N/query"], ok, fail),
    );
    check(
      "N/sftp",
      [
        "DEFAULT_PORT_NUMBER",
        "MAX_CONNECT_TIMEOUT",
        "MAX_PORT_NUMBER",
        "MIN_CONNECT_TIMEOUT",
        "MIN_PORT_NUMBER",
      ],
      (ok, fail) => require(["N/sftp"], ok, fail),
    );
    check("N/task", ["ActionCondition"], (ok, fail) =>
      require(["N/task"], ok, fail),
    );
    check(
      "N/task/accounting/recognition",
      ["TaskStatus", "TaskType"],
      (ok, fail) => require(["N/task/accounting/recognition"], ok, fail),
    );
    check(
      "N/workbook",
      [
        "Aggregation",
        "AspectType",
        "ChartType",
        "ConstantType",
        "DateTimeHierarchy",
        "DateTimeProperty",
        "ExpressionType",
        "FontStyle",
        "FontWeight",
        "Image",
        "Position",
        "Stacking",
        "TemporalUnit",
        "TextAlign",
        "TextDecorationLine",
        "TextDecorationStyle",
        "TotalLine",
        "Unit",
      ],
      (ok, fail) => require(["N/workbook"], ok, fail),
    );
    return result;
  },
}));
