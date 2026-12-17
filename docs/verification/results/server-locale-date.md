# `Date` locale methods and `Intl` in a 2.0 and a 2.1 RESTlet

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** hand check, not a runner probe: two RESTlets deployed with SDF in a disposable project, called from the browser (same-origin `fetch`, GET, request `Content-Type: text/plain`)
- **Script type:** RESTlet (one tagged `@NApiVersion 2.0`, one `@NApiVersion 2.1`)
- **Contradictions settled:** C-028 (the 2.0 half)
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked, so the 2.0 file ran on the 2.0 engine. The runner's [date-locale-string](date-locale-string.md) probe covers 2.1 only; this check adds the 2.0 side (D-09 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)). Both scripts were deleted afterwards.

## Test

The 2.0 RESTlet; the 2.1 one is identical except `@NApiVersion 2.1` and "2.1 RESTlet" in the description:

```js
/**
 * q10 (D-09): Date locale methods and Intl in a 2.0 RESTlet.
 *
 * @NApiVersion 2.0
 * @NScriptType Restlet
 */
define([], function () {
    function attempt(fn) {
        try {
            return fn();
        } catch (e) {
            return "THROWS: " + e.name + ": " + e.message;
        }
    }
    function get() {
        var date = new Date(Date.UTC(2012, 11, 21, 12));
        var out = {};
        out.engineToSource = typeof Object.prototype.toSource;
        out.enginePromise = typeof Promise;
        out.toLocaleDateString = attempt(function () {
            return date.toLocaleDateString();
        });
        out.toLocaleDateString_deDE = attempt(function () {
            return date.toLocaleDateString("de-DE", {
                year: "numeric",
                month: "long",
                day: "numeric",
            });
        });
        out.toLocaleString = attempt(function () {
            return date.toLocaleString();
        });
        out.toLocaleTimeString = attempt(function () {
            return date.toLocaleTimeString();
        });
        out.toString = attempt(function () {
            return date.toString();
        });
        out.typeofIntl = typeof Intl;
        if (typeof Intl !== "undefined") {
            out.resolvedOptions = attempt(function () {
                var o = Intl.DateTimeFormat().resolvedOptions();
                return {
                    locale: o.locale,
                    timeZone: o.timeZone,
                    calendar: o.calendar,
                    numberingSystem: o.numberingSystem,
                };
            });
        }
        return JSON.stringify(out);
    }
    return { get: get };
});
```

## Results

Both answered HTTP 200 with `Content-Type: text/plain;charset=utf-8`. The bodies, each one line of JSON, are shown indented:

2.0 (Rhino: `toSource` is a function, no `Promise`):

```json
{
    "engineToSource": "function",
    "enginePromise": "undefined",
    "toLocaleDateString": "December 21, 2012",
    "toLocaleDateString_deDE": "December 21, 2012",
    "toLocaleString": "December 21, 2012, 4:00:00 AM PST",
    "toLocaleTimeString": "4:00:00 AM PST",
    "toString": "Fri Dec 21 2012 04:00:00 GMT-0800 (PST)",
    "typeofIntl": "undefined"
}
```

2.1 (Graal: no `toSource`, `Promise` is a function):

```json
{
    "engineToSource": "undefined",
    "enginePromise": "function",
    "toLocaleDateString": "12/21/2012",
    "toLocaleDateString_deDE": "21. Dezember 2012",
    "toLocaleString": "12/21/2012, 4:00:00 AM",
    "toLocaleTimeString": "4:00:00 AM",
    "toString": "Fri Dec 21 2012 04:00:00 GMT-0800 (PST)",
    "typeofIntl": "object",
    "resolvedOptions": {
        "locale": "en-US",
        "timeZone": "America/Los_Angeles",
        "calendar": "gregory",
        "numberingSystem": "latn"
    }
}
```

## Explanation

**2.0** has no `Intl`. Its `toLocale*` methods ignore the locale and options arguments (`"de-DE"` with a long-date format gives the same English long date) and use a long English format with a zone abbreviation: `December 21, 2012`, `December 21, 2012, 4:00:00 AM PST`.

**2.1** has `Intl` (`en-US`, `America/Los_Angeles`), honours `"de-DE"`, and by default gives en-US numeric short dates without a zone: `12/21/2012`, `12/21/2012, 4:00:00 AM`. That matches [date-locale-string](date-locale-string.md).

So Oracle's date page is right that 2.0 gives the long format and 2.1 the short one, right that 2.0 ignores a locale and options, and wrong that 2.1 ignores them (C-028).

**Time zone.** Both engines printed 12:00 UTC as 04:00 PST: the scripts ran in the Pacific time zone, not in UTC. Whether that zone is the server's, the company's or the running user's time zone preference was not checked: no preference was read. The `server-locale-timezone` probe (awaiting its first run) reads the user's and the company's time zone beside the same outputs. It ran later: the running user's preference was America/New_York, yet `Intl` and the `Date` methods still used America/Los_Angeles; only `N/format` followed the preference ([server-locale-timezone](server-locale-timezone.md)).

## Decision

- C-028's 2.0 half is now observed: the long English format, with locale and options ignored, in a 2.0 RESTlet.
- `noServerLocaleDateString` (D-09) was not built here (#192, maintainer decision 6) because the time zone was open. The `server-locale-timezone` probe then showed the default zone is the server's, not the user's preference, and the rule was built as `warn` in `all`, later moved to `recommended` ([server-locale-timezone](server-locale-timezone.md)).
