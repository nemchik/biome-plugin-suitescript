/**
 * Which browser and Node globals exist in a server script? `noBrowserGlobals`
 * adds each of `btoa`, `atob`, `Buffer`, `TextEncoder`, `DOMParser`,
 * `XMLSerializer`, `setTimeout` and `setInterval` that this shows missing
 * (spec #192, user story 35, #52 to #55). For each it reports `typeof` and,
 * when it is a function, whether a minimal call works. The package guide
 * already recorded the timer functions as undefined in a RESTlet at 2026.2;
 * this probe records them with the engine for the results page.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noBrowserGlobals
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
    // typeof never throws on an undeclared name, so each read is safe.
    t("typeof", () => ({
      atob: typeof atob,
      Buffer: typeof Buffer,
      btoa: typeof btoa,
      clearInterval: typeof clearInterval,
      clearTimeout: typeof clearTimeout,
      DOMParser: typeof DOMParser,
      fetch: typeof fetch,
      globalThis: typeof globalThis,
      queueMicrotask: typeof queueMicrotask,
      setInterval: typeof setInterval,
      setTimeout: typeof setTimeout,
      structuredClone: typeof structuredClone,
      TextDecoder: typeof TextDecoder,
      TextEncoder: typeof TextEncoder,
      URL: typeof URL,
      URLSearchParams: typeof URLSearchParams,
      XMLSerializer: typeof XMLSerializer,
    }));
    if (typeof btoa === "function") t("btoa('ab')", () => btoa("ab"));
    if (typeof atob === "function") t("atob('YWI=')", () => atob("YWI="));
    if (typeof Buffer === "function") {
      t("Buffer.from('ab').toString('base64')", () =>
        Buffer.from("ab").toString("base64"),
      );
    }
    if (typeof TextEncoder === "function") {
      t(
        "new TextEncoder().encode('ab').length",
        () => new TextEncoder().encode("ab").length,
      );
    }
    if (typeof DOMParser === "function") {
      t("DOMParser parses XML", () => {
        const doc = new DOMParser().parseFromString("<a/>", "text/xml");
        return doc.documentElement.nodeName;
      });
    }
    if (typeof XMLSerializer === "function") {
      t("new XMLSerializer() type", () => typeof new XMLSerializer());
    }
    return result;
  },
}));
