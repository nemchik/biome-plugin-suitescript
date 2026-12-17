/**
 * Which time zone do the `Date` locale methods use in a 2.1 server script:
 * the running user's time zone preference, the company's, or a fixed server
 * zone? A hand check (server-locale-date) saw a 2.0 and a 2.1 RESTlet both
 * print 12:00 UTC as 04:00 PST, with `Intl` reporting `America/Los_Angeles`,
 * but did not read any preference to compare (D-09 in
 * docs/research/suitescript-2-0-vs-2-1.md). This reads the running user's
 * `TIMEZONE` preference (from `runtime` and from `N/config`), the company's
 * time zone (`N/config` company information), and sets them beside what
 * `Intl`, `getTimezoneOffset`, `toString`, `toLocaleString` and
 * `N/format` (which follows the user's preference) give for one fixed UTC
 * instant. Read-only; it returns no user, role or record id. If a preference
 * read fails, the error is the result for that key.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-028
 */
define(["N/config", "N/format", "N/runtime"], (config, format, runtime) => ({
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
    // 21 December 2012, 12:00 UTC, as in date-locale-string.
    const date = new Date(Date.UTC(2012, 11, 21, 12));
    t("Intl.DateTimeFormat().resolvedOptions().timeZone", () =>
      typeof Intl === "undefined"
        ? "no Intl"
        : Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
    t("getTimezoneOffset()", () => date.getTimezoneOffset());
    t("toString()", () => date.toString());
    t("toLocaleString()", () => date.toLocaleString());
    t("format.format DATETIME", () =>
      format.format({ type: format.Type.DATETIME, value: date }),
    );
    t("runtime user preference TIMEZONE", () =>
      runtime.getCurrentUser().getPreference({ name: "TIMEZONE" }),
    );
    t("config user preferences TIMEZONE", () => {
      const prefs = config.load({ type: config.Type.USER_PREFERENCES });
      return {
        text: prefs.getText({ fieldId: "TIMEZONE" }),
        value: prefs.getValue({ fieldId: "TIMEZONE" }),
      };
    });
    t("config company information timezone", () => {
      const info = config.load({ type: config.Type.COMPANY_INFORMATION });
      return {
        text: info.getText({ fieldId: "timezone" }),
        value: info.getValue({ fieldId: "timezone" }),
      };
    });
    return result;
  },
}));
