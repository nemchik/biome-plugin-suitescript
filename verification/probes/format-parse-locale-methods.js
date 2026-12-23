/**
 * Do `toLocaleDateString()`, `toLocaleTimeString()` and `toLocaleString()` of a
 * `Date` made by `format.parse` with a `timezone` use the server's locale and
 * zone (#296)? format-parse-timezone settled what instant the parse returns, but
 * called `toLocaleString()` only, and at an hour with one calendar day in every
 * zone involved. date-locale-string called all three, but never on a parsed `Date`.
 *
 * The instant is 21 December 2012 06:30 UTC: 20 December in Los Angeles, the
 * server's zone, and 21 December in New York, Tokyo and UTC. So a date alone
 * tells the server's zone from the zone that was parsed. The text to parse is what
 * `format.format` gives for the instant in the same zone.
 *
 * For each parsed `Date` and method: what a call without arguments gives, whether
 * a plain `Date` of the same instant gives the same, whether naming the server's
 * own locale and zone gives the same, and what naming the parsed zone gives.
 * Controls: a plain `Date`, a parse without `timezone`, and the call that names
 * the parsed zone, which should differ. A `DATE` parse is a case of its own,
 * since Oracle documents `timezone` for the two date-time types only.
 *
 * Read only, no permission; it returns no user, role or record id.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-028
 * @rule noServerLocaleDateString
 */
define(["N/format", "N/runtime"], (format, runtime) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e?.name}: ${e?.message}`;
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
    const METHODS = [
      "toLocaleDateString",
      "toLocaleTimeString",
      "toLocaleString",
    ];
    const INSTANT = Date.UTC(2012, 11, 21, 6, 30);
    const server = Intl.DateTimeFormat().resolvedOptions();
    result["server locale"] = server.locale;
    result["server zone"] = server.timeZone;
    for (const name of ["TIMEZONE", "LANGUAGE"]) {
      t(`runtime user preference ${name}`, () =>
        runtime.getCurrentUser().getPreference({ name }),
      );
    }

    /** What each method gives for `date`, set beside a plain Date of the same instant. */
    const describe = (date, zone) => {
      const plain = new Date(date.getTime());
      const out = {};
      for (const method of METHODS) {
        try {
          const text = date[method]();
          const named = date[method](server.locale, { timeZone: zone });
          out[method] = {
            "no arguments": text,
            "same as a plain Date": text === plain[method](),
            "same with the server's locale and zone named":
              text ===
              date[method](server.locale, { timeZone: server.timeZone }),
            [`timeZone ${zone}`]: named,
            "timeZone changes it": named !== text,
          };
        } catch (e) {
          out[method] = `THROWS: ${e?.name}: ${e?.message}`;
        }
      }
      return out;
    };
    /** Formats the instant, parses the text back with the same options and describes the Date. */
    const parseBack = (type, zone) => {
      const options = zone ? { timezone: zone, type } : { type };
      const input = format.format({ ...options, value: new Date(INSTANT) });
      const date = format.parse({ ...options, value: input });
      if (typeof date?.getTime !== "function") {
        return { input, "not a Date": date === null ? "null" : typeof date };
      }
      return {
        input,
        "own locale methods": METHODS.filter((m) => Object.hasOwn(date, m)),
        "parsed instant": date.toISOString(),
        "the instant that was formatted": date.getTime() === INSTANT,
        ...describe(date, zone ?? "UTC"),
      };
    };

    const { AMERICA_NEW_YORK, ASIA_TOKYO } = format.Timezone;
    t("plain Date (control)", () => describe(new Date(INSTANT), "UTC"));
    for (const type of ["DATETIME", "DATETIMETZ", "DATE"]) {
      for (const zone of [AMERICA_NEW_YORK, ASIA_TOKYO, undefined]) {
        t(`${type}, ${zone ? `timezone ${zone}` : "no timezone"}`, () =>
          parseBack(format.Type[type], zone),
        );
      }
    }
    return result;
  },
}));
