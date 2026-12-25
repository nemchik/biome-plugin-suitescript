/**
 * What do `new URL(...)` and `new URLSearchParams(...)` do in a RESTlet? The
 * OWASP skill's server samples marked GOOD use both. server-globals and
 * server-globals-browser-node read `typeof` of each as "undefined"; the error
 * a call gives was only seen for `console` and `fetch`.
 *
 * Each case reports the value it gave, or the error's name, its message and
 * whether it is a ReferenceError. Controls: a constructor that exists, which
 * must work, and a made-up one, whose error shows what a missing name gives.
 * url-constructors-suitelet asks the same in a Suitelet.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noUnavailableServerGlobals
 */
define([], () => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = { returned: fn() };
      } catch (e) {
        result[key] = {
          isReferenceError: e instanceof ReferenceError,
          message: e?.message,
          name: e?.name,
        };
      }
    };
    t("control that must work: new Map", () => new Map([["a", 1]]).size);
    t("control that must fail: a made-up constructor", () =>
      String(new SsvNoSuchConstructor("a")),
    );
    t("new URL", () => new URL("https://example.com/").hostname);
    t("new URLSearchParams", () => new URLSearchParams({ a: "b" }).toString());
    return result;
  },
}));
