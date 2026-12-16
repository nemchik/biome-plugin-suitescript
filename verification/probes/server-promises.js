/**
 * Which modules' promise APIs work in a 2.1 server script? Oracle's 2.0/2.1
 * differences page says server-side promises work only with `N/dataStore`,
 * `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`,
 * and other modules' promise APIs throw (D-13 in
 * docs/research/suitescript-2-0-vs-2-1.md). This calls two listed modules'
 * and two of `N/record`'s, which is not listed. The runner's role has no
 * record permission, so an `N/record` promise that works rejects with
 * `INSUFFICIENT_PERMISSION` (or a missing-record error), while one that is
 * unsupported throws or rejects with another error: the error's name tells
 * them apart. Nothing is saved.
 *
 * Every Promise here settles or the call throws synchronously; a Promise that
 * never settles would fail the whole probe with HTTP 400 (package guide).
 *
 * No rule or contradiction yet: #233 cites it for its D-13 rule.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
 */
define(["N/query", "N/record", "N/search"], (query, record, search) => ({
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
      result.typeof = {
        "query.runSuiteQL.promise": typeof query.runSuiteQL.promise,
        "record.create.promise": typeof record.create.promise,
        "record.load.promise": typeof record.load.promise,
        "search.create.promise": typeof search.create.promise,
      };
    } catch (e) {
      result.typeof = `THROWS: ${e.name}: ${e.message}`;
    }
    // Starts one call and describes how it ended, as a Promise that always settles.
    const settle = (key, start, describe) => {
      let promise;
      try {
        promise = start();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
        return Promise.resolve();
      }
      if (!promise || typeof promise.then !== "function") {
        result[key] = `returned ${typeof promise}, not a Promise`;
        return Promise.resolve();
      }
      return promise.then(
        (value) => {
          try {
            result[key] = { resolved: describe(value) };
          } catch (e) {
            result[key] = `resolved, describing THROWS: ${e.name}`;
          }
        },
        (e) => {
          result[key] = `REJECTS: ${e?.name}: ${e?.message}`;
        },
      );
    };
    return Promise.all([
      settle(
        "query.runSuiteQL.promise (listed)",
        () => query.runSuiteQL.promise({ query: "SELECT 1 AS n FROM DUAL" }),
        (set) => set.asMappedResults(),
      ),
      settle(
        "search.create.promise (listed)",
        () =>
          search.create.promise({ columns: ["internalid"], type: "customer" }),
        (s) => typeof s.run,
      ),
      settle(
        "record.load.promise (not listed)",
        () => record.load.promise({ id: 1, type: "customer" }),
        (r) => typeof r.getValue,
      ),
      settle(
        "record.create.promise (not listed)",
        () => record.create.promise({ type: "customer" }),
        (r) => typeof r.getValue,
      ),
    ]).then(() => result);
  },
}));
