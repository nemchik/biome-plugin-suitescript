/**
 * The Suitelet half of #68's shadowing check: what happens in a Suitelet when
 * a module parameter reuses the name of the other global (`N/log` bound to
 * `util`, `N/util` bound to `log`)? The RESTlet half is globals-shadowing. The
 * upgrade skill says renaming `log` or `util` "can break logging or utility
 * calls".
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @contradiction C-001
 * @rule noGlobalShadowing
 */
define(["N/log", "N/util"], (util, log) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    // Engine report: docs/verification/automation.md, "Engine report".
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
    t("util (bound to N/log): typeof debug", () => typeof util.debug);
    t("util (bound to N/log): typeof isArray", () => typeof util.isArray);
    t("log (bound to N/util): typeof isArray", () => typeof log.isArray);
    t("log (bound to N/util): typeof debug", () => typeof log.debug);
    t("log.isArray([]) on the shadowing binding", () => log.isArray([]));
    t("util.debug call on the shadowing binding", () => {
      util.debug("probe", "N/log bound to util in a Suitelet");
      return "ok";
    });
    return result;
  },
}));
