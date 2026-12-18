/**
 * Do the promise APIs of `N/action`, `N/dataset`, `N/documentCapture`,
 * `N/machineTranslation` and `N/currentRecord` work in a 2.1 server script?
 * Oracle's "Promises in SuiteScript 2.1 Server Scripts" lists only `N/dataStore`,
 * `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and
 * says other modules' promise APIs result in an error; the list proved
 * incomplete (C-043: `N/record` and `N/email` work, `N/file` and `N/render` have
 * no `.promise`). These five are the modules left whose functions carry a
 * `.promise` member in the type definitions. When this probe was written,
 * `noServerPromiseUnsupported` reported them on Oracle's page alone; it now
 * reports a `<module>.<function>.promise(...)` in a server script only where
 * the server has no such member (the list server-promise-members reads).
 *
 * For each function with a `.promise` member it reports whether the member
 * exists, then calls the promise form and the synchronous form with the same
 * arguments and records how each ended (resolved, rejected, threw). Nothing is
 * written or spent:
 *
 * - read calls get valid arguments: `action.find` and `action.get` (approve)
 *   on sales orders, `dataset.describe` and `dataset.load` on the first dataset
 *   `dataset.list()` gives (its id is never returned), and
 *   `documentCapture.getRemainingConcurrency` and `getRemainingFreeUsage`;
 * - calls that would act or spend (`action.execute`, `documentToText`,
 *   `documentToStructure`, `translate`) get an empty options object, so both
 *   forms should fail on the missing argument: the same argument error from the
 *   promise means it reached the implementation; a TypeError or an
 *   "unsupported" error means it did not;
 * - `dataset.describe` and `dataset.load` also run with an id that does not
 *   exist, for the same comparison when no dataset can be read;
 * - `currentRecord.get` (a client module) is called with no arguments.
 *
 * Each module is loaded with its own `require` inside `run()`, never as a
 * `define` dependency, so a module the account lacks is reported rather than
 * stopping the host from loading. It also lists every function of each module
 * that carries a `.promise` member at run time.
 *
 * A writing probe only because the package classes `N/action`,
 * `N/documentCapture` and `N/machineTranslation` as writing modules (package
 * guide, Modules); it writes nothing. `TRAN_SALESORD` is for the action lookups
 * on sales orders. No permission is declared for the datasets: SDF refused
 * `REPO_ANALYTICS` (SuiteAnalytics Workbook) at VIEW ("Invalid permlevel
 * reference key VIEW for permkey REPO_ANALYTICS"), so a dataset call may fail
 * on permission; both forms then still meet the same call. It returns plain
 * values only: never a record, a dataset id or a document.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission TRAN_SALESORD VIEW
 * @rule noServerPromiseUnsupported
 * @contradiction C-043
 */
define([], () => ({
  async run() {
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

    // Loads a module with the given require; gives the module or undefined,
    // and records how the load went under `<label>.loaded`.
    const load = (label, requireIt) => {
      const out = { loaded: "neither, before require returned" };
      result[label] = out;
      let module;
      try {
        requireIt(
          (m) => {
            out.loaded = "success";
            module = m;
          },
          (e) => {
            out.loaded = `error: ${e?.name}: ${e?.message}`;
          },
        );
      } catch (e) {
        out.loaded = `THROWS: ${e.name}: ${e.message}`;
      }
      if (module) {
        try {
          out["with .promise"] = Object.keys(module)
            .filter((key) => typeof module[key]?.promise === "function")
            .sort();
        } catch (e) {
          out["with .promise"] = `THROWS: ${e.name}: ${e.message}`;
        }
      }
      return module;
    };

    const describeError = (e) => `${e?.name}: ${e?.message}`;
    // Calls `owner[name]` and `owner[name].promise` with the same options and
    // records both outcomes under `<label>.<case>`.
    const pair = async (label, owner, name, caseName, options, describe) => {
      const out = {};
      result[label][caseName] = out;
      const fn = owner[name];
      out.typeofPromise = typeof fn?.promise;
      if (typeof fn?.promise === "function") {
        let promise;
        try {
          promise = options === undefined ? fn.promise() : fn.promise(options);
        } catch (e) {
          out.promise = `THROWS: ${describeError(e)}`;
        }
        if (!out.promise) {
          if (!promise || typeof promise.then !== "function") {
            out.promise = `returned ${typeof promise}, not a Promise`;
          } else {
            try {
              out.promise = { resolved: describe(await promise) };
            } catch (e) {
              out.promise = `REJECTS: ${describeError(e)}`;
            }
          }
        }
      }
      try {
        const value =
          options === undefined ? owner[name]() : owner[name](options);
        out.sync = { returned: describe(value) };
      } catch (e) {
        out.sync = `THROWS: ${describeError(e)}`;
      }
    };
    const kind = (value) =>
      value === null ? "null" : Array.isArray(value) ? "array" : typeof value;

    // N/action
    const action = load("N/action", (ok, fail) =>
      require(["N/action"], ok, fail),
    );
    if (action) {
      await pair(
        "N/action",
        action,
        "find",
        "find salesorder",
        { recordType: "salesorder" },
        (value) =>
          value && typeof value === "object"
            ? { actions: Object.keys(value).sort() }
            : kind(value),
      );
      await pair(
        "N/action",
        action,
        "get",
        "get salesorder approve",
        { id: "approve", recordType: "salesorder" },
        (value) => ({
          execute: typeof value?.execute,
          id: value?.id === "approve" ? "approve" : kind(value?.id),
        }),
      );
      await pair("N/action", action, "execute", "execute {}", {}, kind);
    }

    // N/dataset
    const dataset = load("N/dataset", (ok, fail) =>
      require(["N/dataset"], ok, fail),
    );
    if (dataset) {
      let firstId;
      try {
        const list = dataset.list();
        result["N/dataset"].list = `${kind(list)} of ${list?.length}`;
        firstId = list?.[0]?.id;
      } catch (e) {
        result["N/dataset"].list = `THROWS: ${describeError(e)}`;
      }
      const describeDataset = (value) => ({
        columns: kind(value?.columns),
        run: typeof value?.run,
        type: kind(value),
      });
      const describeDescribe = (value) =>
        Array.isArray(value) ? `array of ${value.length}` : kind(value);
      if (firstId) {
        await pair(
          "N/dataset",
          dataset,
          "describe",
          "describe first dataset",
          { id: firstId },
          describeDescribe,
        );
        await pair(
          "N/dataset",
          dataset,
          "load",
          "load first dataset",
          { id: firstId },
          describeDataset,
        );
      } else {
        result["N/dataset"]["first dataset"] = "none listed";
      }
      await pair(
        "N/dataset",
        dataset,
        "describe",
        "describe missing id",
        { id: "custdataset_bps9_does_not_exist" },
        describeDescribe,
      );
      await pair(
        "N/dataset",
        dataset,
        "load",
        "load missing id",
        { id: "custdataset_bps9_does_not_exist" },
        describeDataset,
      );
    }

    // N/documentCapture
    const capture = load("N/documentCapture", (ok, fail) =>
      require(["N/documentCapture"], ok, fail),
    );
    if (capture) {
      await pair(
        "N/documentCapture",
        capture,
        "getRemainingConcurrency",
        "getRemainingConcurrency()",
        undefined,
        kind,
      );
      await pair(
        "N/documentCapture",
        capture,
        "getRemainingFreeUsage",
        "getRemainingFreeUsage()",
        undefined,
        kind,
      );
      await pair(
        "N/documentCapture",
        capture,
        "documentToText",
        "documentToText {}",
        {},
        kind,
      );
      await pair(
        "N/documentCapture",
        capture,
        "documentToStructure",
        "documentToStructure {}",
        {},
        kind,
      );
    }

    // N/machineTranslation
    const translation = load("N/machineTranslation", (ok, fail) =>
      require(["N/machineTranslation"], ok, fail),
    );
    if (translation) {
      await pair(
        "N/machineTranslation",
        translation,
        "translate",
        "translate {}",
        {},
        kind,
      );
    }

    // N/currentRecord (a client module)
    const current = load("N/currentRecord", (ok, fail) =>
      require(["N/currentRecord"], ok, fail),
    );
    if (current) {
      await pair(
        "N/currentRecord",
        current,
        "get",
        "get()",
        undefined,
        (value) => ({ getValue: typeof value?.getValue, type: kind(value) }),
      );
    }
    return result;
  },
}));
