# Which time zone the `Date` locale methods use in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/server-locale-timezone.js](../../../verification/probes/server-locale-timezone.js)
- **Contradictions settled:** none (completes C-028's time zone question)
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

[date-locale-string](date-locale-string.md) and [server-locale-date](server-locale-date.md) saw 12:00 UTC printed as 04:00 PST in 2.0 and 2.1 server scripts, but read no preference to say whose zone that is (D-09, C-028). The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0 with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1 and reported the 2.1 engine.

## Test

```js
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
```

## Results

The time strings below have a narrow no-break space (U+202F) before `AM` and `PM`, as the server returned them; the JSON writes it as its escape, `\u202f`, so this page holds keyboard characters only.

```json
{
    "Intl.DateTimeFormat().resolvedOptions().timeZone": "America/Los_Angeles",
    "config company information timezone": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Set Up Company' permission to access this page. Please contact your account administrator.",
    "config user preferences TIMEZONE": "THROWS: SSS_INVALID_API_USAGE: Invalid API usage. You must use getValue to return the value set with setValue. ",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "format.format DATETIME": "12/21/2012 7:00:00 am",
    "getTimezoneOffset()": 480,
    "runtime user preference TIMEZONE": "America/New_York",
    "toLocaleString()": "12/21/2012, 4:00:00\u202fAM",
    "toString()": "Fri Dec 21 2012 04:00:00 GMT-0800 (PST)"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4980,
        "before": 5000
    }
}
```

### Second run: company time zone set to Central (2026-12-16)

The company's time zone was Pacific (America/Los_Angeles). The maintainer set it to Central (America/Chicago) by hand (Setup > Company > Company Information), reran the same probe unchanged, then restored Pacific and confirmed it. The running user's preference stayed America/New_York. The output was identical to the first run:

```json
{
    "Intl.DateTimeFormat().resolvedOptions().timeZone": "America/Los_Angeles",
    "config company information timezone": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Set Up Company' permission to access this page. Please contact your account administrator.",
    "config user preferences TIMEZONE": "THROWS: SSS_INVALID_API_USAGE: Invalid API usage. You must use getValue to return the value set with setValue. ",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "format.format DATETIME": "12/21/2012 7:00:00 am",
    "getTimezoneOffset()": 480,
    "runtime user preference TIMEZONE": "America/New_York",
    "toLocaleString()": "12/21/2012, 4:00:00 AM",
    "toString()": "Fri Dec 21 2012 04:00:00 GMT-0800 (PST)"
}
```

## Explanation

The running user's time zone preference was **America/New_York** (`runtime.getCurrentUser().getPreference`), but the engine's default zone is **America/Los_Angeles**: `Intl` reports it, `getTimezoneOffset()` is 480 (UTC-8 in December), and `toString()` and `toLocaleString()` print 12:00 UTC as 4:00 AM Pacific. Only `N/format`'s `format.format` with `DATETIME` followed the preference: 7:00 am, Eastern. So the `Date` locale methods ignore the user's time zone preference in a server script; a date printed with them is in the server's zone.

The second run settles whose zone it is. With the company's time zone set to Central, the engine still reported America/Los_Angeles and printed 4:00 AM PST, and `format.format` still followed the user (7:00 am, Eastern). So the default is a fixed server zone (Pacific): it follows neither the company's time zone nor the user's preference, and no account setting tested changes it. (The probe cannot read the company's time zone, which needs the Set Up Company permission; the change was made and checked by hand.)

A `Date` from `format.parse` with a `timezone` holds the true instant, but `toLocaleString()` of it still renders in this server zone ([format-parse-timezone](format-parse-timezone.md)), so parsing with the user's zone does not make the locale methods safe.

Two reads failed for reasons unrelated to the question:

- `config company information timezone`: `INSUFFICIENT_PERMISSION` (Set Up Company), as above.
- `config user preferences TIMEZONE`: `SSS_INVALID_API_USAGE: ... You must use getValue to return the value set with setValue.` That is a probe bug: `getText` on a field read from `config.load` is refused the same way as on a record after `setValue` (compare [record-decimal-trailing-zeros](record-decimal-trailing-zeros.md)). The `runtime` read of the same preference worked, so the result stands.

The probe has no expected output: the time zones belong to the account and the running user.

## Decision

- `noServerLocaleDateString` (D-09) is built: in a server script it reports `toLocaleDateString` and `toLocaleTimeString`, and `toLocaleString` on a `new Date(...)`, called without a `timeZone` option, and recommends `N/format` or an explicit `timeZone`. It is `warn`: the call works and returns a date in the server's zone, which is wrong for most users but may be what an author meant (ADR 0013). It was first placed in `all`, because no source states it as a requirement (docs/rule-priority.md). After the second run the maintainer moved it to `recommended` (2026-12-16): the default zone is a fixed server zone that no account or user setting controls, while `N/format` follows the user, so the output is in the wrong zone for every user outside Pacific time. Its source comment cites this page and records the override.
- C-028's time zone question is answered: the default ignores both the user's preference and the company's time zone.
