# `N/https` refuses an `http://` URL with `SSS_INVALID_URL`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/https-plain-http-url.js](../../../verification/probes/https-plain-http-url.js)
- **Contradictions settled:** C-054
- **Issue:** [#323](https://github.com/nemchik/biome-plugin-suitescript/issues/323), [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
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
                    "the host's page": /Example Domain/.test(
                        String(response?.body),
                    ),
                };
            } catch (e) {
                result[key] =
                    `THROWS: ${e?.name}: ${String(e?.message).slice(0, 300)}`;
            }
        };
        t("https.get without url", () => https.get({}));
        t("http.get without url", () => http.get({}));
        t("https.get, https:// (control)", () => https.get({ url: SECURE }));
        t("http.get of N/http, http:// (control)", () =>
            http.get({ url: PLAIN }),
        );
        t("https.get, http://", () => https.get({ url: PLAIN }));
        t("https.post, http://", () =>
            https.post({ body: "probe=1", url: PLAIN }),
        );
        t("https.request, http://", () =>
            https.request({ method: https.Method.GET, url: PLAIN }),
        );
        return result;
    },
}));
```

## Results

```json
{
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "http.get of N/http, http:// (control)": {
        "code": 200,
        "the host's page": true
    },
    "http.get without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: checkParams: Missing a required argument: options.url",
    "https.get without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url",
    "https.get, http://": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL.",
    "https.get, https:// (control)": {
        "code": 200,
        "the host's page": true
    },
    "https.post, http://": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL.",
    "https.request, http://": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL."
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4940,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

`https.get`, `https.post` and `https.request` each threw `SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL.` for `http://example.com/`.

The controls show that the refusal is about `N/https` and the scheme, not the host or the network: `https.get` of the same host with `https://` returned 200 and the host's page, and so did `http.get` of `N/http` with the `http://` URL.

So Oracle's [N/https page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html) is right that the module "does not allow the HTTP protocol". The message its member pages give for this error, "The URL must be a fully qualified HTTP/HTTPS URL.", is not the one NetSuite gives, and the OWASP skill's bad sample, an `https.post` to an `http://` URL marked "data sent in cleartext", would throw instead of sending anything.

`https.get` and `http.get` without `url` threw `SSS_MISSING_REQD_ARGUMENT`, naming `options.url`, for `requireOptions`.

Not tested: `https.put`, `https.delete`, the `.promise` forms, and a client script.

There is no `https-plain-http-url.expect.json`: the controls depend on another host answering.

## Decision

- C-054 is verified: `N/https` refuses the URL.
- [`noPlainHttpUrl`](../../rules/noPlainHttpUrl.md) stays an `error`, and its message, "N/https does not allow http:// URLs.", is right. Its comment and page cite this result instead of calling the claim unverified.
- [`requireOptions`](../../rules/requireOptions.md) cites it for `url`.
