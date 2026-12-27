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
          (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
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
            const text = String(formatter.format({ number: 1234.5 }));
            if (text.replace(/\D/g, "").startsWith("12345")) working.add(name);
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
    const unknown = cases["locale alone, one that does not exist (control)"];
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
