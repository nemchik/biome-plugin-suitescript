/**
 * The Suitelet half of #68: are `log` and `util` globals in a Suitelet, and
 * are they the same objects as the `N/log` and `N/util` modules? The RESTlet
 * half is globals-log-util. The learning skill says N/log is "not globally
 * available"; the upgrade skill and Oracle's `util Object` page say it is
 * loaded by default.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @contradiction C-001
 * @rule noGlobalShadowing
 */
define(["N/log", "N/util"], (logModule, utilModule) => ({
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
    t("typeof log (global)", () => typeof log);
    t("typeof util (global)", () => typeof util);
    t("log.debug works as a global", () => {
      log.debug("probe", "global log works in a Suitelet");
      return "ok";
    });
    t("N/log module is the global log", () => logModule === log);
    t("N/util module is the global util", () => utilModule === util);
    t("util.isArray works as a global", () => util.isArray([]));
    return result;
  },
}));
