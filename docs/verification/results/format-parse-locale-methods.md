# The locale methods of a `Date` from `format.parse` use the server's locale and zone

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/format-parse-locale-methods.js](../../../verification/probes/format-parse-locale-methods.js)
- **Contradictions settled:** C-028 (it was verified already; this adds the locale methods of a parsed `Date`)
- **Issue:** [#296](https://github.com/nemchik/biome-plugin-suitescript/issues/296)

## Test

```js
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
                    const named = date[method](server.locale, {
                        timeZone: zone,
                    });
                    out[method] = {
                        "no arguments": text,
                        "same as a plain Date": text === plain[method](),
                        "same with the server's locale and zone named":
                            text ===
                            date[method](server.locale, {
                                timeZone: server.timeZone,
                            }),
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
            const input = format.format({
                ...options,
                value: new Date(INSTANT),
            });
            const date = format.parse({ ...options, value: input });
            if (typeof date?.getTime !== "function") {
                return {
                    input,
                    "not a Date": date === null ? "null" : typeof date,
                };
            }
            return {
                input,
                "own locale methods": METHODS.filter((m) =>
                    Object.hasOwn(date, m),
                ),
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
```

## Results

The space before `AM` and `PM` in the output is a narrow no-break space (U+202F), written here as the escape `\u202f`.

```json
{
    "DATE, no timezone": {
        "input": "12/20/2012",
        "own locale methods": [],
        "parsed instant": "2012-12-20T08:00:00.000Z",
        "the instant that was formatted": false,
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "12/20/2012",
            "timeZone changes it": false
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 12:00:00\u202fAM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "12/20/2012, 8:00:00\u202fAM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "12:00:00\u202fAM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "8:00:00\u202fAM",
            "timeZone changes it": true
        }
    },
    "DATE, timezone America/New_York": {
        "input": "12/20/2012",
        "own locale methods": [],
        "parsed instant": "2012-12-20T08:00:00.000Z",
        "the instant that was formatted": false,
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone America/New_York": "12/20/2012",
            "timeZone changes it": false
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 12:00:00\u202fAM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone America/New_York": "12/20/2012, 3:00:00\u202fAM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "12:00:00\u202fAM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone America/New_York": "3:00:00\u202fAM",
            "timeZone changes it": true
        }
    },
    "DATE, timezone Asia/Tokyo": {
        "input": "12/20/2012",
        "own locale methods": [],
        "parsed instant": "2012-12-20T08:00:00.000Z",
        "the instant that was formatted": false,
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone Asia/Tokyo": "12/20/2012",
            "timeZone changes it": false
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 12:00:00\u202fAM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone Asia/Tokyo": "12/20/2012, 5:00:00\u202fPM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "12:00:00\u202fAM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone Asia/Tokyo": "5:00:00\u202fPM",
            "timeZone changes it": true
        }
    },
    "DATETIME, no timezone": {
        "input": "12/21/2012 1:30:00 am",
        "own locale methods": [],
        "parsed instant": "2012-12-21T06:30:00.000Z",
        "the instant that was formatted": true,
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "12/21/2012",
            "timeZone changes it": true
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "12/21/2012, 6:30:00\u202fAM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "6:30:00\u202fAM",
            "timeZone changes it": true
        }
    },
    "DATETIME, timezone America/New_York": {
        "input": "12/21/2012 1:30:00 am",
        "own locale methods": [],
        "parsed instant": "2012-12-21T06:30:00.000Z",
        "the instant that was formatted": true,
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone America/New_York": "12/21/2012",
            "timeZone changes it": true
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone America/New_York": "12/21/2012, 1:30:00\u202fAM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone America/New_York": "1:30:00\u202fAM",
            "timeZone changes it": true
        }
    },
    "DATETIME, timezone Asia/Tokyo": {
        "input": "12/21/2012 3:30:00 pm",
        "own locale methods": [],
        "parsed instant": "2012-12-21T06:30:00.000Z",
        "the instant that was formatted": true,
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone Asia/Tokyo": "12/21/2012",
            "timeZone changes it": true
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone Asia/Tokyo": "12/21/2012, 3:30:00\u202fPM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone Asia/Tokyo": "3:30:00\u202fPM",
            "timeZone changes it": true
        }
    },
    "DATETIMETZ, no timezone": {
        "input": "12/21/2012 1:30:00 am",
        "own locale methods": [],
        "parsed instant": "2012-12-21T06:30:00.000Z",
        "the instant that was formatted": true,
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "12/21/2012",
            "timeZone changes it": true
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "12/21/2012, 6:30:00\u202fAM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "6:30:00\u202fAM",
            "timeZone changes it": true
        }
    },
    "DATETIMETZ, timezone America/New_York": {
        "input": "12/21/2012 1:30:00 am",
        "own locale methods": [],
        "parsed instant": "2012-12-21T06:30:00.000Z",
        "the instant that was formatted": true,
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone America/New_York": "12/21/2012",
            "timeZone changes it": true
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone America/New_York": "12/21/2012, 1:30:00\u202fAM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone America/New_York": "1:30:00\u202fAM",
            "timeZone changes it": true
        }
    },
    "DATETIMETZ, timezone Asia/Tokyo": {
        "input": "12/21/2012 3:30:00 pm",
        "own locale methods": [],
        "parsed instant": "2012-12-21T06:30:00.000Z",
        "the instant that was formatted": true,
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone Asia/Tokyo": "12/21/2012",
            "timeZone changes it": true
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone Asia/Tokyo": "12/21/2012, 3:30:00\u202fPM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone Asia/Tokyo": "3:30:00\u202fPM",
            "timeZone changes it": true
        }
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "plain Date (control)": {
        "toLocaleDateString": {
            "no arguments": "12/20/2012",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "12/21/2012",
            "timeZone changes it": true
        },
        "toLocaleString": {
            "no arguments": "12/20/2012, 10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "12/21/2012, 6:30:00\u202fAM",
            "timeZone changes it": true
        },
        "toLocaleTimeString": {
            "no arguments": "10:30:00\u202fPM",
            "same as a plain Date": true,
            "same with the server's locale and zone named": true,
            "timeZone UTC": "6:30:00\u202fAM",
            "timeZone changes it": true
        }
    },
    "runtime user preference LANGUAGE": "en_US",
    "runtime user preference TIMEZONE": "America/New_York",
    "server locale": "en-US",
    "server zone": "America/Los_Angeles"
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

The instant is 20 December in the server's zone (America/Los_Angeles) and 21 December in New York, Tokyo and UTC, so the date alone tells the zones apart.

- **A `timezone` does not carry over.** For `DATETIME` and `DATETIMETZ`, parsed with America/New_York, with Asia/Tokyo or without a `timezone`, the parse gave back the instant that was formatted, and `toLocaleDateString()` gave `12/20/2012`: the day before the one in the text that was parsed (`12/21/2012`). `toLocaleTimeString()` and `toLocaleString()` gave the server's time, 10:30 PM.
- **It is an ordinary `Date`.** It has no locale methods of its own. Each method gave what a plain `Date` of the same instant gives, and what naming the server's own locale (en-US) and zone gives.
- **The running user's preference does not matter.** It was America/New_York in this run.
- **Naming the zone works.** With `{ timeZone: "America/New_York" }` or `{ timeZone: "Asia/Tokyo" }` each method gave the date and time of the parsed text.
- **`DATE` ignores `timezone`.** `format.format` gave `12/20/2012` with every zone, though it was 21 December in New York and Tokyo, and the parse gave midnight in the server's zone each time. That fits Oracle, which documents `timezone` for the two date-time types only.

This completes [format-parse-timezone](format-parse-timezone.md), which called `toLocaleString()` only, at an hour with one calendar day in every zone. It ran in a RESTlet.

There is no `format-parse-locale-methods.expect.json`: the output holds the running user's preferences.

## Decision

[`noServerLocaleDateString`](../../rules/noServerLocaleDateString.md) is right to report these calls on a `Date` from `format.parse` with a `timezone`: the finding #296 asked about is confirmed, and the rule does not change. Its comment and page cite this result, and C-028 links here.
