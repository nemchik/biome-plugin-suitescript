# `getCurrencyFormatter` of `N/format/i18n` works with `locale` alone, and refuses `currency` and `locale` together

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-27
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/currency-formatter-locale.js](../../../verification/probes/currency-formatter-locale.js)
- **Contradictions settled:** C-068, C-074
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * Can `getCurrencyFormatter` of `N/format/i18n` be called with `locale` and no
 * `currency` (C-068)? The type definitions require `currency` and have no `locale`;
 * Oracle's page says each is required only if the other is not given, and never both.
 *
 * The function is called with `currency` alone (the control), with `locale` alone,
 * with both and with neither. When it returns a formatter, that formatter formats one
 * number, so the result says whether it works and not only that the call was accepted.
 * Two more controls: a locale that does not exist (an error that names the locale
 * shows that the option is read) and an invented option alone, which should fail as a
 * call with neither does.
 *
 * `reading` sums up each case that is not a control. It starts with INCONCLUSIVE when
 * the first control does not work, when the invented option is accepted too, or when
 * the case gives a permission error. Text is written with escapes for every character
 * outside ASCII, since a formatted amount can hold a currency sign or a no-break space
 * (lesson 31 in docs/verification/automation.md).
 *
 * `locale used` states what the text shows about the locale: whether `en_US` and
 * `it_IT` give different text, and what became of the locale that does not exist. It
 * does not change `reading`, which is about whether the call works.
 *
 * Nothing is read or saved, and no permission is declared, so it runs in the runner.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-068
 * @rule requireOptions
 * @rule noUnknownOptions
 */
define(["N/format/i18n"], (i18n) => ({
    run() {
        const ascii = (value) =>
            String(value)
                .slice(0, 300)
                .replace(
                    /[^ -~]/g,
                    (c) =>
                        `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
                );
        const failure = (e) => `THROWS: ${e?.name}: ${ascii(e?.message)}`;
        const attempt = (f) => {
            try {
                return f();
            } catch (e) {
                return failure(e);
            }
        };
        const CASES = {
            "both, currency and locale": { currency: "USD", locale: "it_IT" },
            "currency alone (control)": { currency: "USD" },
            "currency alone, another": { currency: "EUR" },
            "currency that does not exist (control)": { currency: "SSV" },
            "invented option alone (control)": { ssvNoSuchOption: "en_US" },
            "locale alone, en_US": { locale: "en_US" },
            "locale alone, IT_IT as in Oracle's sample": { locale: "IT_IT" },
            "locale alone, it_IT": { locale: "it_IT" },
            "locale alone, one that does not exist (control)": {
                locale: "ssv_NO_SUCH",
            },
            neither: {},
        };
        const cases = {};
        // The cases whose formatter wrote the number's digits.
        const working = new Set();
        for (const [name, options] of Object.entries(CASES)) {
            cases[name] = attempt(() => {
                const formatter = i18n.getCurrencyFormatter({ ...options });
                if (!formatter) return `returned ${formatter}`;
                return {
                    currency: attempt(() => ascii(formatter.currency)),
                    formatted: attempt(() => {
                        const text = String(
                            formatter.format({ number: 1234.5 }),
                        );
                        if (text.replace(/\D/g, "").startsWith("12345"))
                            working.add(name);
                        return ascii(text);
                    }),
                    symbol: attempt(() => ascii(formatter.symbol)),
                };
            });
        }
        const read = (name) => {
            const outcome = cases[name];
            if (!working.has("currency alone (control)")) {
                return "INCONCLUSIVE, the control does not work";
            }
            if (typeof cases["invented option alone (control)"] === "object") {
                return "INCONCLUSIVE, an invented option is accepted too";
            }
            if (working.has(name)) return "accepted, and the formatter works";
            if (typeof outcome === "object") {
                return "accepted, but the formatter does not format the number";
            }
            if (/permission/i.test(outcome)) {
                return "INCONCLUSIVE, a permission error";
            }
            return `not accepted: ${outcome}`;
        };
        const reading = {};
        for (const name of Object.keys(CASES)) {
            if (!name.includes("(control)")) reading[name] = read(name);
        }
        const textOf = (name) =>
            working.has(name) ? cases[name].formatted : undefined;
        const american = textOf("locale alone, en_US");
        const italian = textOf("locale alone, it_IT");
        const unknown =
            cases["locale alone, one that does not exist (control)"];
        const localeUsed = {
            "en_US and it_IT give different text":
                american && italian
                    ? american !== italian
                    : "not known: one of them did not format the number",
            "the locale that does not exist":
                typeof unknown === "object"
                    ? `accepted, formatted ${unknown.formatted}`
                    : unknown,
        };
        return {
            cases,
            // Engine report: docs/verification/automation.md, "Engine report".
            engine: {
                graal: typeof Graal,
                guess:
                    typeof Object.prototype.toSource === "function"
                        ? "2.0"
                        : typeof Promise === "function"
                          ? "2.1"
                          : "unknown",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            },
            "locale used": localeUsed,
            reading,
        };
    },
}));
```

## Results

The probe writes every character outside ASCII as an escape: `\u20ac` is the euro sign and `\u202f` a narrow no-break space.

```json
{
    "cases": {
        "both, currency and locale": "THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments.",
        "currency alone (control)": {
            "currency": "USD",
            "formatted": "$1,234.50",
            "symbol": "$"
        },
        "currency alone, another": {
            "currency": "EUR",
            "formatted": "\\u20ac1\\u202f234,50",
            "symbol": "\\u20ac"
        },
        "currency that does not exist (control)": "THROWS: SSS_INVALID_CURRENCY_ID: You have entered an invalid currency symbol or internal ID: getCurrencyFormatter.",
        "invented option alone (control)": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: currency, locale",
        "locale alone, IT_IT as in Oracle's sample": {
            "currency": "EUR",
            "formatted": "\\u20ac1.234,50",
            "symbol": "\\u20ac"
        },
        "locale alone, en_US": {
            "currency": "USD",
            "formatted": "$1,234.50",
            "symbol": "$"
        },
        "locale alone, it_IT": {
            "currency": "EUR",
            "formatted": "\\u20ac1.234,50",
            "symbol": "\\u20ac"
        },
        "locale alone, one that does not exist (control)": {
            "currency": "NOK",
            "formatted": "NOK1,234.50",
            "symbol": "NOK"
        },
        "neither": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: currency, locale"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "locale used": {
        "en_US and it_IT give different text": true,
        "the locale that does not exist": "accepted, formatted NOK1,234.50"
    },
    "reading": {
        "both, currency and locale": "not accepted: THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments.",
        "currency alone, another": "accepted, and the formatter works",
        "locale alone, IT_IT as in Oracle's sample": "accepted, and the formatter works",
        "locale alone, en_US": "accepted, and the formatter works",
        "locale alone, it_IT": "accepted, and the formatter works",
        "neither": "not accepted: THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: currency, locale"
    }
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

| Options                                   | Result                                |
| ----------------------------------------- | ------------------------------------- |
| `currency` alone                          | accepted, the formatter works         |
| `locale` alone: `en_US`, `it_IT`, `IT_IT` | accepted, the formatter works         |
| both                                      | throws `MUTUALLY_EXCLUSIVE_ARGUMENTS` |
| neither, or only an invented option       | throws `NEITHER_ARGUMENT_DEFINED`     |

[Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1558023369.html) is right about which options a call needs: each option is "required if" the other "is not specified", and they are "mutually exclusive". The type definitions, which require `currency` and have no `locale`, are wrong.

The locale is used, not only accepted: `en_US` gave a formatter for USD and `$1,234.50`, `it_IT` one for EUR and `\u20ac1.234,50`. `IT_IT`, as Oracle's sample writes it, gave the same as `it_IT`.

`ssv_NO_SUCH`, meant as a locale that does not exist, was accepted too, and gave a formatter for NOK. Oracle's page lists `INVALID_LOCALE` for a locale that "is not valid". This does not show that every made-up locale is accepted: `NO` is the country code of Norway and NOK its currency, so NetSuite probably read the country from the string (inferred). When `INVALID_LOCALE` is thrown was not tested.

The page's table of errors is wrong in two places (C-074):

- It lists `SSS_MISSING_REQD_ARGUMENT` for "Currency parameter is missing". Without `currency`, the call works when it has a `locale`, and throws `NEITHER_ARGUMENT_DEFINED` when it has none, which the same table lists for "Both parameters are missing".
- It lists `SSS_INVALID_CURRENCY` for a currency that "is not valid". The made-up currency threw `SSS_INVALID_CURRENCY_ID`.

Not tested: client scripts, which the page also lists, other script types, and other locales.

`currency-formatter-locale.expect.json` holds this output, so a later run shows a change.

## Decision

C-068 is verified: `locale` alone is valid. C-074 is new and verified. No rule was changed with this page. Linting the shapes with the built rules shows what they report today:

| Options          | [`requireOptions`](../../rules/requireOptions.md) (error) | [`noUnknownOptions`](../../rules/noUnknownOptions.md) (warning) | Right?                                 |
| ---------------- | --------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------- |
| `locale` alone   | needs `currency`                                          | does not take `locale`                                          | no, two false reports                  |
| both             | nothing                                                   | does not take `locale`                                          | the call fails, but for another reason |
| neither          | needs `currency`                                          | nothing                                                         | the call fails; `locale` would do too  |
| `currency` alone | nothing                                                   | nothing                                                         | yes                                    |

The maintainer decided on 2026-12-27 to fix this in 3.0. The comment and the page of `requireOptions` still call this function unverified, and the comment of `noUnknownOptions` says that an option the type definitions do not list is ignored, which does not hold for `locale`. They are to be updated with the change to the rules.
