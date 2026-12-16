/**
 * Does `console.*` output from a server script reach the execution log, or go
 * nowhere? `noServerConsole`'s level depends on it (#208). Each `console`
 * method and, as controls, `log.debug`, `log.audit` and `log.error` write a
 * title or text carrying a marker unique to the run. The probe then reads the
 * execution log (`scriptnote`, see script-note-read) for rows carrying the
 * marker, and reports their count by log type, never their text. If the
 * controls are missing too, the log was not written yet or the deployment's
 * log level hid them, and the console counts are no evidence; the probe reads
 * three times to give a late write a chance.
 *
 * It declares SuiteScript (`ADMI_CUSTOMSCRIPT`), which reading `scriptnote`
 * needs (script-note-read).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission ADMI_CUSTOMSCRIPT VIEW
 * @rule noServerConsole
 */
define(["N/log", "N/query"], (log, query) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        const value = fn();
        result[key] = value === undefined ? "ok" : value;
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
    t("typeof console", () => typeof console);
    const methods = ["debug", "error", "info", "log", "trace", "warn"];
    t("typeof console methods", () => {
      const out = {};
      for (const m of methods) out[m] = typeof console[m];
      return out;
    });

    const marker = `ssvconsole${Date.now()}`;
    for (const m of methods) {
      t(`console.${m}`, () => console[m](`${marker} console.${m}`));
    }
    t("log.debug (control)", () =>
      log.debug({ details: "control", title: `${marker} log.debug` }),
    );
    t("log.audit (control)", () =>
      log.audit({ details: "control", title: `${marker} log.audit` }),
    );
    t("log.error (control)", () =>
      log.error({ details: "control", title: `${marker} log.error` }),
    );

    // Counts by log type of the rows that carry the marker, with the source
    // each came from: a console row is told apart by the method name in it.
    const sql = `SELECT sn.type AS t, sn.title AS title, sn.detail AS detail FROM scriptnote sn WHERE sn.title LIKE '%${marker}%' OR sn.detail LIKE '%${marker}%'`;
    for (const attempt of [1, 2, 3]) {
      t(`execution log rows, read ${attempt}`, () => {
        const counts = {};
        for (const row of query.runSuiteQL({ query: sql }).asMappedResults()) {
          const text = `${row.title || ""} ${row.detail || ""}`;
          const source =
            /(console|log)\.(debug|error|info|log|trace|warn|audit)/.exec(text);
          const key = `${source ? source[0] : "unknown source"} as ${row.t}`;
          counts[key] = (counts[key] || 0) + 1;
        }
        return counts;
      });
    }
    return result;
  },
}));
