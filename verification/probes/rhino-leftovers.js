/**
 * Do Rhino-only behaviours that legacy 2.0 code may rely on survive in a 2.1
 * server script? Not on Oracle's differences page: candidates from the move
 * from Rhino (2.0) to GraalJS (2.1), listed as unverified in
 * docs/research/suitescript-2-0-vs-2-1.md ("Candidates outside Oracle's
 * list"). Reads the Rhino error properties on a caught engine error and on a
 * caught `SuiteScriptError`, and how `new Date` parses non-ISO strings.
 * Values are types or ISO strings, never a file name or line text.
 *
 * No rule or contradiction yet: a difference found here goes to #233.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
 */
define(["N/query"], (query) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    t("engine", () => ({
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    }));
    const caught = (fn) => {
      try {
        fn();
      } catch (e) {
        return e;
      }
      return undefined;
    };
    const rhinoProperties = (e) => ({
      columnNumber: typeof e.columnNumber,
      fileName: typeof e.fileName,
      javaException: typeof e.javaException,
      lineNumber: typeof e.lineNumber,
      rhinoException: typeof e.rhinoException,
      stack: Array.isArray(e.stack) ? "array" : typeof e.stack,
    });
    t("TypeError from the engine", () =>
      rhinoProperties(
        caught(() => {
          const nothing = null;
          return nothing.x;
        }),
      ),
    );
    t("new Error('m')", () => rhinoProperties(new Error("m")));
    t("SuiteScriptError from query.runSuiteQL", () =>
      rhinoProperties(
        caught(() =>
          query.runSuiteQL({ query: "SELECT nothing FROM no_such_table" }),
        ),
      ),
    );
    const parsed = (text) => {
      const date = new Date(text);
      return Number.isNaN(date.getTime()) ? "Invalid Date" : date.toISOString();
    };
    for (const text of [
      "1/15/2025",
      "15/1/2025",
      "2025-01-15",
      "2025/01/15",
      "January 15, 2025",
      "15 Jan 2025",
      "Jan 15 2025 10:00:00 GMT",
    ]) {
      t(`new Date('${text}')`, () => parsed(text));
    }
    t("timezone offset in minutes on 2025-01-15", () =>
      new Date(Date.UTC(2025, 0, 15)).getTimezoneOffset(),
    );
    return result;
  },
}));
