# What `format.parse` with a `timezone` returns, and how the result renders on the server

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/format-parse-timezone.js](../../../verification/probes/format-parse-timezone.js)
- **Contradictions settled:** none (adds to C-028)
- **Issue:** [#237](https://github.com/nemchik/biome-plugin-suitescript/issues/237), [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

`noServerLocaleDateString` reports `toLocaleDateString()` of a `Date` returned by `format.parse` with a `timezone`. If the parse shifted the instant into the named zone, rendering it in the server's zone might give the intended text. The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0 with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1.

## Test

```js
/**
 * What `Date` does `format.parse` return for a date-time string with a
 * `timezone`, and how does that `Date` render? `noServerLocaleDateString`
 * reports a `toLocaleDateString()` of a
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
                out["format.format, same timezone"] =
                    `THROWS: ${e.name}: ${e.message}`;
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
            t(
                `parse ${type}, ${zone ? `timezone ${zone}` : "no timezone"}`,
                () => {
                    const options = { type: format.Type[type], value: input };
                    if (timezone) options.timezone = timezone;
                    return describe(format.parse(options), timezone);
                },
            );
        }
        return result;
    },
}));
```

## Results

The time strings below have a narrow no-break space (U+202F) before `AM` and `PM`, as the server returned them; the JSON writes it as its escape, `\u202f`, so this page holds keyboard characters only.

```json
{
    "Intl.DateTimeFormat().resolvedOptions().timeZone": "America/Los_Angeles",
    "input": "12/21/2012 7:00:00 am",
    "parse DATETIME, no timezone": {
        "format.format, same timezone": "12/21/2012 7:00:00 am",
        "hours after 12:00 UTC": 0,
        "toISOString": "2012-12-21T12:00:00.000Z",
        "toLocaleString()": "12/21/2012, 4:00:00\u202fAM"
    },
    "parse DATETIME, timezone AMERICA_LOS_ANGELES": {
        "format.format, same timezone": "12/21/2012 7:00:00 am",
        "hours after 12:00 UTC": 3,
        "toISOString": "2012-12-21T15:00:00.000Z",
        "toLocaleString()": "12/21/2012, 7:00:00\u202fAM"
    },
    "parse DATETIME, timezone AMERICA_NEW_YORK": {
        "format.format, same timezone": "12/21/2012 7:00:00 am",
        "hours after 12:00 UTC": 0,
        "toISOString": "2012-12-21T12:00:00.000Z",
        "toLocaleString()": "12/21/2012, 4:00:00\u202fAM"
    },
    "parse DATETIMETZ, no timezone": {
        "format.format, same timezone": "12/21/2012 7:00:00 am",
        "hours after 12:00 UTC": 0,
        "toISOString": "2012-12-21T12:00:00.000Z",
        "toLocaleString()": "12/21/2012, 4:00:00\u202fAM"
    },
    "parse DATETIMETZ, timezone AMERICA_NEW_YORK": {
        "format.format, same timezone": "12/21/2012 7:00:00 am",
        "hours after 12:00 UTC": 0,
        "toISOString": "2012-12-21T12:00:00.000Z",
        "toLocaleString()": "12/21/2012, 4:00:00\u202fAM"
    },
    "runtime user preference TIMEZONE": "America/New_York"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 5000,
        "before": 5000
    }
}
```

## Explanation

`format.parse` returns the true instant that the text denotes in the named zone. `12/21/2012 7:00:00 am` parsed as `DATETIME` with `AMERICA_NEW_YORK` is 12:00 UTC (7:00 Eastern), and with `AMERICA_LOS_ANGELES` it is 15:00 UTC (7:00 Pacific). With no `timezone` it is 12:00 UTC: the running user's preference (America/New_York) is used, as Oracle's `format.parse` page says. `DATETIMETZ` gave the same instants as `DATETIME`. `format.format` with the same zone turns each back into the input text.

The returned `Date` carries no zone. `toLocaleString()` renders it in the server's zone, America/Los_Angeles ([server-locale-timezone](server-locale-timezone.md)): the New York parse prints `4:00:00 AM`, not the `7:00` the text said. The Los Angeles parse prints `7:00:00 AM` only because the named zone is the server's. So a date parsed with the user's zone and then rendered with a `toLocale*` method without a `timeZone` option is still shown in the server's zone, which is what `noServerLocaleDateString` reports.

Oracle's sentence "For server scripts, the string returned is based on the current time in the Pacific Time Zone" does not describe the parse: the instants above follow the `timezone` option or the user's preference, not Pacific time. It does match what the `Date` locale methods do with the result.

## Decision

- `noServerLocaleDateString` is right to report `toLocaleDateString()` (and the other locale methods) of a `format.parse` result without a `timeZone` option: no rule change. Its source comment cites this page.
- C-028 and [server-locale-timezone](server-locale-timezone.md) link here.
