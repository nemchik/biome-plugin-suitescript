# A Suitelet cannot set `Strict-Transport-Security`; NetSuite sends its own

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner), and a hand check: a Suitelet deployed with SDF `project:deploy` and opened in a browser
- **Probe:** [verification/probes/suitelet-hsts-header.js](../../../verification/probes/suitelet-hsts-header.js)
- **Script type:** Suitelet
- **Contradictions settled:** C-018
- **Issue:** [#231](https://github.com/nemchik/biome-plugin-suitescript/issues/231)

## Test

```js
/**
 * C-018: may a Suitelet set `Strict-Transport-Security`? The OWASP skill sets
 * it as a security header; Oracle's Suitelet response header blocklist names
 * it, and says setting one throws `SSS_INVALID_HEADER`. The probe writes its
 * own response, so a refused call comes back as `THROWS`. suitelet-blocked-
 * header-control sets `Server`, from the same list, to show what a refusal
 * looks like.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @contradiction C-018
 * @rule noBlockedResponseHeader
 */
define([], () => ({
    run(_params, { response }) {
        response.setHeader({
            name: "Strict-Transport-Security",
            value: "max-age=300",
        });
        response.write({
            output: JSON.stringify({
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
            }),
        });
    },
}));
```

### Hand check: a Suitelet opened in a browser

Not a runner probe. A Suitelet deployed with SDF `project:deploy` was opened in Chrome with the session, `&case=hsts` added to its URL, and the response headers read in the browser:

```js
/**
 * #39 and C-018 (from #227 step 2): does a Set-Cookie or Strict-Transport-Security
 * header a Suitelet sets reach the browser? Open it in a browser with DevTools.
 * Default: the two Set-Cookie calls. With &case=hsts: Strict-Transport-Security.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest({ request, response }) {
        const r = {};
        const t = (k, f) => {
            try {
                r[k] = f();
            } catch (e) {
                r[k] = "THROWS: " + e.name + ": " + e.message;
            }
        };
        if (request.parameters.case === "hsts") {
            t("setHeader Strict-Transport-Security", () => {
                response.setHeader({
                    name: "Strict-Transport-Security",
                    value: "max-age=60",
                });
                return "ok";
            });
        } else {
            t("setHeader Set-Cookie", () => {
                response.setHeader({
                    name: "Set-Cookie",
                    value: "sv_set=1; Path=/; Secure; HttpOnly; SameSite=Lax",
                });
                return "ok";
            });
            t("addHeader Set-Cookie", () => {
                response.addHeader({
                    name: "Set-Cookie",
                    value: "sv_add=2; Path=/; Secure; HttpOnly; SameSite=Strict",
                });
                return "ok";
            });
        }
        response.write(JSON.stringify(r));
    },
}));
```

## Results

```json
"THROWS: SSS_INVALID_HEADER: One or more headers are not valid."
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "Suitelet": {
        "after": 1000,
        "before": 1000
    }
}
```

### Hand check result

The body was `{"setHeader Strict-Transport-Security":"THROWS: SSS_INVALID_HEADER: One or more headers are not valid."}`. The response carried one `Strict-Transport-Security` header, the platform's own `max-age=31536000`; the script's `max-age=60` was not sent.

## Explanation

Setting `Strict-Transport-Security` on a Suitelet response throws `SSS_INVALID_HEADER`, the same refusal as `Server` in [the control](suitelet-blocked-header-control.md), in the runner's Suitelet host and in a Suitelet opened in a browser. Oracle's blocklist is right. The OWASP skill's advice to set the header cannot work in a Suitelet, and it is not needed: NetSuite already sends `Strict-Transport-Security: max-age=31536000` on the response.

## Decision

`noBlockedResponseHeader` keeps `Strict-Transport-Security` on its list and stays `error` in `recommended`. Its source comment and the README cite this page. C-018 is verified.
