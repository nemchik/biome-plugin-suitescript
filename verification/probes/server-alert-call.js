/**
 * What do `alert`, `confirm`, `prompt` and `print` do when a server script
 * calls them? server-globals-browser-node found these four defined in a RESTlet
 * and a Suitelet, while `noBrowserGlobals` reports `alert` as missing. #311
 * needs to know whether a call works, does nothing or throws. They are called
 * in a probe of their own, so a call that spoils the response cannot take the
 * other probe's results with it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noBrowserGlobals
 */
define([], () => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        const value = fn();
        result[key] =
          `returned ${value === null ? "null" : typeof value}: ${String(value).slice(0, 80)}`;
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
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
    // A name that is not defined, to show what a missing global does.
    t("fetch (control, missing)", () => fetch("probe"));
    t("alert", () => alert("probe"));
    t("confirm", () => confirm("probe"));
    t("prompt", () => prompt("probe", "default"));
    t("print", () => print("probe"));
    return result;
  },
}));
