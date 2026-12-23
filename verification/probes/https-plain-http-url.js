/**
 * Does `N/https` refuse an `http://` URL (#323)? Oracle's module page says it
 * "does not allow the HTTP protocol", while its `https.get` page says the URL must
 * be "a fully qualified HTTP/HTTPS URL" (C-054, added by #341).
 * `noPlainHttpUrl` reports such a call as an error, and no test has shown it.
 *
 * `https.get`, `https.post` and `https.request` are each called with the
 * `http://` URL. Controls: `https.get` with the `https://` URL of the same host,
 * and `http.get` of `N/http` with the `http://` one, which show that the host and
 * plain HTTP can both be reached, so a refusal is about `N/https` and the scheme.
 * Any status code means the request was sent, whatever the code: the host may
 * well refuse a POST. It does not show whether NetSuite kept plain HTTP or
 * changed the scheme itself.
 *
 * It also calls `https.get` and `http.get` without `url`, for `requireOptions`;
 * those cannot send anything.
 *
 * At most five requests go to example.com, a host reserved for examples; two if
 * `N/https` refuses `http://`. They carry no header of ours and no account data,
 * only the POST body `probe=1`. The answer is reported as its status code and
 * whether the host's page came back.
 *
 * `@writes` because the package classes `N/https` and `N/http` as writing
 * modules; the requests leave nothing behind.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noPlainHttpUrl
 * @rule requireOptions
 */
define(["N/http", "N/https"], (http, https) => ({
  run() {
    const BUDGET_MS = 25000;
    const started = Date.now();
    const PLAIN = "http://example.com/";
    const SECURE = "https://example.com/";
    const result = {};
    // Engine report: docs/verification/automation.md, "Engine report".
    result.engine = {
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    };
    const t = (key, send) => {
      const at = Date.now();
      if (at - started > BUDGET_MS) {
        result[key] = "SKIPPED: out of time";
        return;
      }
      try {
        const response = send();
        result[key] = {
          code: response?.code,
          "the host's page": /Example Domain/.test(String(response?.body)),
        };
      } catch (e) {
        result[key] = `THROWS: ${e?.name}: ${String(e?.message).slice(0, 300)}`;
      }
    };
    t("https.get without url", () => https.get({}));
    t("http.get without url", () => http.get({}));
    t("https.get, https:// (control)", () => https.get({ url: SECURE }));
    t("http.get of N/http, http:// (control)", () => http.get({ url: PLAIN }));
    t("https.get, http://", () => https.get({ url: PLAIN }));
    t("https.post, http://", () => https.post({ body: "probe=1", url: PLAIN }));
    t("https.request, http://", () =>
      https.request({ method: https.Method.GET, url: PLAIN }),
    );
    return result;
  },
}));
