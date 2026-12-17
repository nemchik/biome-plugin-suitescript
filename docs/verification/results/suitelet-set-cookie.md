# A Suitelet can set `Set-Cookie`, and the browser stores the cookies

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner), and a hand check: a Suitelet deployed with SDF `project:deploy` and opened in a browser
- **Probe:** [verification/probes/suitelet-set-cookie.js](../../../verification/probes/suitelet-set-cookie.js)
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#39](https://github.com/nemchik/biome-plugin-suitescript/issues/39)

## Test

```js
/**
 * #39: may a Suitelet set `Set-Cookie`? noInsecureCookie assumes it can (the
 * OWASP skill says Suitelet cookies "must include security attributes"). The
 * probe writes its own response; a call the real response refuses comes back
 * as `THROWS`. It shows acceptance only: whether a browser receives the
 * cookies is a maintainer step, since requestSuitelet keeps only the first
 * value of each header. Cookie names start with `sv_` so they are reported
 * whole.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @rule noInsecureCookie
 */
define([], () => ({
    run(_params, { response }) {
        response.setHeader({
            name: "Set-Cookie",
            value: "sv_set=1; Path=/; Secure; HttpOnly; SameSite=Lax",
        });
        response.addHeader({
            name: "Set-Cookie",
            value: "sv_add=2; Path=/; Secure; HttpOnly; SameSite=Strict",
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

### Hand check: Suitelets opened in a browser

Not a runner probe. The runner reads the host's response through `requestSuitelet`, so it cannot show what reaches a browser. Two Suitelets were deployed with SDF `project:deploy` and opened in Chrome with the session: the first sets the cookies, the second, loaded afterwards, reports which `sv_` cookies the browser sent back (an `HttpOnly` cookie is invisible to page scripts).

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

```js
/**
 * #39 follow-up: did the browser store the HttpOnly sv_ cookies the headers
 * Suitelet set? Reports only whether each sv_ name arrives in the Cookie header
 * (values never printed), plus how many other cookies arrived.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest({ request, response }) {
        const h = request.headers || {};
        const raw = Object.keys(h)
            .filter((k) => k.toLowerCase() === "cookie")
            .map((k) => String(h[k]))
            .join("; ");
        const names = raw
            .split(";")
            .map((s) => s.trim().split("=")[0])
            .filter(Boolean);
        response.write(
            JSON.stringify({
                cookieHeaderSeen: raw.length > 0,
                sv_set: names.includes("sv_set"),
                sv_add: names.includes("sv_add"),
                otherCount: names.filter((n) => !n.startsWith("sv_")).length,
            }),
        );
    },
}));
```

## Results

```json
{
    "body": "{\"engine\":{\"graal\":\"undefined\",\"guess\":\"2.1\",\"promise\":\"function\",\"toSource\":\"undefined\"}}",
    "headers": {
        "content-type": "text/plain;charset=utf-8",
        "set-cookie": [
            "sv_set=1; Path=/; Secure; HttpOnly; SameSite=Lax",
            "sv_add=2; Path=/; Secure; HttpOnly; SameSite=Strict"
        ]
    },
    "status": 200
}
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

The first Suitelet's body was `{"setHeader Set-Cookie":"ok","addHeader Set-Cookie":"ok"}`. On the later request the echo Suitelet reported `sv_set: true` and `sv_add: true`: the browser stored both cookies and sent them back.

## Explanation

`Set-Cookie` is not on Oracle's Suitelet response blocklist, and NetSuite accepts it: through the runner, `setHeader` and `addHeader` both returned without `THROWS` and both values came back whole, as two `set-cookie` values. In a browser, both cookies (each `Secure; HttpOnly` with a `SameSite` value) were stored and sent back on the next request. So a Suitelet can set cookies, and the OWASP skill's premise for OSCP-008 ("Missing Cookie Security Attributes", rated High) holds.

## Decision

`noInsecureCookie` rises to `error`, the level the OWASP skill's High rating gives a security rule. It stays in no preset ([ADR 0005](../../adr/0005-guessing-rules-are-in-no-preset.md)): it sees only a literal value or a call's text, so it misses a cookie built elsewhere and can report a helper call that adds the attributes itself. Its source comment and opt-in reason no longer say the header is unconfirmed, and they cite this page.
