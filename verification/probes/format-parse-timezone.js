/**
 * What `Date` does `format.parse` return for a date-time string with a
 * `timezone`, and how does that `Date` render? A legacy codebase dry run
 * (#237) met `noServerLocaleDateString` on a `toLocaleDateString()` of a
 * `format.parse` result that named a time zone; if the parse already shifts
 * the instant, rendering it in the server's zone might be what the author
 * meant.
 *
 * What the sources say (read in full, 2026-12-16):
 * - Oracle help, format.parse(options) (section_4388837989): for DATETIME and
 *   DATETIMETZ, `options.timezone` is "The time zone represented by the
 *   options.value string ... If a time zone is not specified, the time zone is
 *   based on user preference. If the time zone is invalid, the time zone is
 *   set to GMT." Also: "For server scripts, the string returned is based on
 *   the current time in the Pacific Time Zone", and "If the value given is not
 *   valid or parsable, the original value passed to options.value is
 *   returned." Its sample (subsect_2100456218) parses a DATE only.
 * - Type definitions (@hitc/netsuite-types 2026.2.11, N/format.d.ts): "If
 *   parsing a string to a timezone, the string must include seconds."
 * - Upgrade skill (breaking-changes.md, unmapped-apis.md) uses
 *   `format.Timezone` with `format.format` only, never with `format.parse`.
 * - server-locale-timezone (2026.2): the server's zone is America/Los_Angeles,
 *   the runner user's preference America/New_York, and `format.format` follows
 *   the preference.
 *
 * It formats 21 December 2012 12:00 UTC as DATETIME text in New York, parses
 * that text back with each type and zone, and reports the parsed instant's
 * offset from 12:00 UTC, `toISOString`, `toLocaleString()` (the server zone)
 * and `format.format` with the same zone. Read-only, no permission; it returns
 * no user, role or record id.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noServerLocaleDateString
 */
define(["N/format", "N/runtime"], (format, runtime) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    const noon = Date.UTC(2012, 11, 21, 12);
    t("runtime user preference TIMEZONE", () =>
      runtime.getCurrentUser().getPreference({ name: "TIMEZONE" }),
    );
    t("Intl.DateTimeFormat().resolvedOptions().timeZone", () =>
      typeof Intl === "undefined"
        ? "no Intl"
        : Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
    t("input", () =>
      format.format({
        timezone: format.Timezone.AMERICA_NEW_YORK,
        type: format.Type.DATETIME,
        value: new Date(noon),
      }),
    );
    const input = result.input;
    if (typeof input !== "string") return result;

    const describe = (value, timezone) => {
      if (typeof value?.getTime !== "function") {
        return {
          "returned the input": value === input,
          "returned type": value === null ? "null" : typeof value,
        };
      }
      const out = {
        "hours after 12:00 UTC": (value.getTime() - noon) / 3600000,
        toISOString: value.toISOString(),
        "toLocaleString()": value.toLocaleString(),
      };
      try {
        const options = { type: format.Type.DATETIME, value };
        if (timezone) options.timezone = timezone;
        out["format.format, same timezone"] = format.format(options);
      } catch (e) {
        out["format.format, same timezone"] = `THROWS: ${e.name}: ${e.message}`;
      }
      return out;
    };
    const cases = [
      ["DATETIME", "AMERICA_NEW_YORK"],
      ["DATETIME", "AMERICA_LOS_ANGELES"],
      ["DATETIME", null],
      ["DATETIMETZ", "AMERICA_NEW_YORK"],
      ["DATETIMETZ", null],
    ];
    for (const [type, zone] of cases) {
      const timezone = zone ? format.Timezone[zone] : undefined;
      t(`parse ${type}, ${zone ? `timezone ${zone}` : "no timezone"}`, () => {
        const options = { type: format.Type[type], value: input };
        if (timezone) options.timezone = timezone;
        return describe(format.parse(options), timezone);
      });
    }
    return result;
  },
}));
