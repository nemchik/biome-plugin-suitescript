# `toLocaleDateString`, `toLocaleString` and `toLocaleTimeString` in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the verification runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/date-locale-string.js](../../../verification/probes/date-locale-string.js)
- **Contradictions settled:** C-028
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

```js
/**
 * What do the `Date` locale methods return in a 2.1 server script, and are a
 * locale and options honoured? Oracle's date page says
 * `toLocaleDateString()` gives the short format in 2.1 and the long one in
 * 2.0, and that locale and options are ignored in both (C-028; D-09 in
 * docs/research/suitescript-2-0-vs-2-1.md). `toLocaleString` and
 * `toLocaleTimeString` are not on Oracle's page. A fixed UTC instant keeps
 * the output stable; the runner's time zone still shifts the local fields.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-028
 */
define([], () => ({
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
        // 21 December 2012, 12:00 UTC (Oracle's sample date, with the month fixed).
        const date = new Date(Date.UTC(2012, 11, 21, 12));
        const options = { day: "numeric", month: "long", year: "numeric" };
        for (const method of [
            "toLocaleDateString",
            "toLocaleString",
            "toLocaleTimeString",
        ]) {
            t(`${method}()`, () => date[method]());
            t(`${method}('en-US')`, () => date[method]("en-US"));
            t(`${method}('de-DE', long date options)`, () =>
                date[method]("de-DE", options),
            );
            t(`${method}('en-US', { timeZone: 'UTC' })`, () =>
                date[method]("en-US", { timeZone: "UTC" }),
            );
        }
        t("typeof Intl", () => typeof Intl);
        t(
            "Intl.DateTimeFormat().resolvedOptions().locale",
            () => Intl.DateTimeFormat().resolvedOptions().locale,
        );
        t(
            "Intl.DateTimeFormat().resolvedOptions().timeZone",
            () => Intl.DateTimeFormat().resolvedOptions().timeZone,
        );
        return result;
    },
}));
```

## Results

The time strings below have a narrow no-break space (U+202F) before `AM` and `PM`, as the server returned them; the JSON writes it as its escape, `\u202f`, so this page holds keyboard characters only.

```json
{
    "Intl.DateTimeFormat().resolvedOptions().locale": "en-US",
    "Intl.DateTimeFormat().resolvedOptions().timeZone": "America/Los_Angeles",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "toLocaleDateString('de-DE', long date options)": "21. Dezember 2012",
    "toLocaleDateString('en-US')": "12/21/2012",
    "toLocaleDateString('en-US', { timeZone: 'UTC' })": "12/21/2012",
    "toLocaleDateString()": "12/21/2012",
    "toLocaleString('de-DE', long date options)": "21. Dezember 2012",
    "toLocaleString('en-US')": "12/21/2012, 4:00:00\u202fAM",
    "toLocaleString('en-US', { timeZone: 'UTC' })": "12/21/2012, 12:00:00\u202fPM",
    "toLocaleString()": "12/21/2012, 4:00:00\u202fAM",
    "toLocaleTimeString('de-DE', long date options)": "21. Dezember 2012 um 04:00:00",
    "toLocaleTimeString('en-US')": "4:00:00\u202fAM",
    "toLocaleTimeString('en-US', { timeZone: 'UTC' })": "12:00:00\u202fPM",
    "toLocaleTimeString()": "4:00:00\u202fAM",
    "typeof Intl": "object"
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

In 2.1, `Intl` exists, the default locale is `en-US` and the time zone `America/Los_Angeles`. `toLocaleDateString()` with no arguments gives `12/21/2012`, the same as with `'en-US'`. A locale and options are honoured: `toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })` gives `21. Dezember 2012`, and `{ timeZone: 'UTC' }` moves `toLocaleString` and `toLocaleTimeString` from 4:00 AM to 12:00 PM.

Oracle's [Formats for Converting Dates to Local Date Strings](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526522746.html) says 2.1 gives the short format `2012-12-21`, 2.0 the long `December 21, 2012`, and that the locale and options are ignored in both (C-028; D-09 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)). Both 2.1 claims are wrong: the short format is `12/21/2012`, and the locale and options work. The 2.0 output was not observed (the runner is 2.1).

## Decision

No `noServerLocaleDateString` yet (#239). The ticket builds the D-09 rule only if the result shows the difference is real, and its level was to be `error` only if 2.1 ignored the locale and options, which it does not. That leaves a `warn` for files tagged 2.0 or 2.x, whose premise is that 2.0's default output differs from 2.1's `12/21/2012`. That 2.0 output is Oracle's claim only, on a page whose 2.1 claims are wrong. A 2.0 RESTlet that returns `new Date(Date.UTC(2012, 11, 21, 12)).toLocaleDateString()`, deployed and called like [restlet-string-return](restlet-string-return.md), would settle it. C-028 is verified for 2.1, the version this plugin assumes (ADR 0004). Later: a hand check observed the 2.0 side ([server-locale-date](server-locale-date.md)), and the `server-locale-timezone` probe showed the default zone ignores the user's preference, so `noServerLocaleDateString` was built on that ground instead, as `warn` in `all`, later moved to `recommended` ([server-locale-timezone](server-locale-timezone.md)).
