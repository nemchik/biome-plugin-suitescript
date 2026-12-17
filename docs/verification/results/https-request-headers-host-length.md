# Host and Content-Length headers set on an `https.request` request

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner), a writing probe (`@writes`)
- **Script type:** RESTlet
- **Probe:** [verification/probes/https-request-headers-host-length.js](../../../verification/probes/https-request-headers-host-length.js)
- **Contradictions settled:** C-048 (for `https.request`)
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's [N/https module page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html), "General Blocked HTTPS Headers", says values set for Connection, Content-Length, Host, JSESSIONID, Trailer, Transfer-Encoding, Upgrade and Via "are discarded". The hand check in [https-blocked-headers](https-blocked-headers.md) settled it only for `https.requestSuitelet`, where `JSESSIONID` got through (C-048), because no external echo could run in the sandbox then. This probe sends `https.request` (method GET) to a public echo service (`postman-echo.com/headers`, dummy values only): a baseline with only a control header, then the control header with Host and Content-Length. The other headers are in [https-request-headers-harmless](https-request-headers-harmless.md) (Connection, JSESSIONID, Trailer, Upgrade, Via) and [https-request-headers-chunked](https-request-headers-chunked.md) (Transfer-Encoding). The probe reported the 2.1 engine.

## Test

```js
/**
 * Does `https.request` (method GET) discard the values of headers Oracle lists as
 * blocked? Oracle's "General Blocked HTTPS Headers" (N/https) says values set
 * for Connection, Content-Length, Host, JSESSIONID, Trailer, Transfer-Encoding,
 * Upgrade and Via are discarded; the hand check covered only
 * `https.requestSuitelet`, where JSESSIONID got through (C-048). This sends
 * three GET requests through `https.request` to a public echo service (dummy
 * values only), each with the control header `X-Bps9-Control`: a baseline,
 * then Host (a name that cannot resolve, so a request routed by it fails),
 * then Content-Length 0.
 * The other headers are in https-request-headers-harmless and
 * https-request-headers-chunked.
 *
 * For each call: whether it threw, the status code, and for each watched header
 * whether the echo got it and with what value. A value that is not ours and
 * holds a dot or a slash (a real host, an address) is shown only by its length.
 * A proxy between NetSuite and the echo may strip hop-by-hop headers, so an
 * absent header shows the value had no effect, not which layer removed it.
 * The echo rate-limits (package guide, Probes that do not cost a deploy): this
 * probe makes three requests; leave a minute between the header probes.
 *
 * `@writes` because the package classes `N/https` as a writing module; the
 * requests leave nothing behind.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noBlockedHttpsHeader
 * @contradiction C-048
 */
define(["N/https"], (https) => ({
    run() {
        const ECHO = "https://postman-echo.com/headers";
        const CONTROL = ["X-Bps9-Control", "bps9-control"];
        const CASES = [
            ["baseline", []],
            ["Host", [["Host", "bps9-host.invalid"]]],
            ["Content-Length", [["Content-Length", "0"]]],
        ];
        const send = (headers) =>
            https.request({ headers, method: https.Method.GET, url: ECHO });

        const WATCH = [
            "connection",
            "content-length",
            "host",
            "jsessionid",
            "trailer",
            "transfer-encoding",
            "upgrade",
            "via",
            CONTROL[0].toLowerCase(),
        ];
        // Each comma-separated part on its own, so a proxy's value merged with ours
        // is never shown in full.
        const parts = (value) => value.split(",").map((part) => part.trim());
        const safe = (value, sent) =>
            parts(value)
                .map((part) =>
                    /bps9/i.test(part) ||
                    part === sent ||
                    /^[\w ;=-]{0,40}$/.test(part)
                        ? part
                        : `<other value, ${part.length} chars>`,
                )
                .join(", ");
        const clean = (text) =>
            String(text)
                .replace(/<script[\s\S]*?<\/script>/gi, " ")
                .replace(/<style[\s\S]*?<\/style>/gi, " ")
                .replace(/<[^>]+>/g, " ")
                .replace(/https?:\/\/\S+/g, "<URL>")
                .replace(/\d{5,}/g, "<N>")
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 200);

        const result = {};
        try {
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
        } catch (e) {
            result.engine = `THROWS: ${e.name}: ${e.message}`;
        }
        for (const [label, extra] of CASES) {
            const headers = { [CONTROL[0]]: CONTROL[1] };
            const sentByName = { [CONTROL[0].toLowerCase()]: CONTROL[1] };
            for (const [name, value] of extra) {
                headers[name] = value;
                sentByName[name.toLowerCase()] = value;
            }
            const out = { sent: Object.keys(headers).sort() };
            result[label] = out;
            const started = Date.now();
            let res;
            try {
                res = send(headers);
            } catch (e) {
                out.ms = Date.now() - started;
                out.threw = `${e.name}: ${e.message}`;
                continue;
            }
            out.ms = Date.now() - started;
            out.code = res.code;
            let seen;
            try {
                seen = JSON.parse(res.body)?.headers;
            } catch (_e) {
                seen = undefined;
            }
            if (!seen || typeof seen !== "object") {
                out.body = `no headers in the body (${String(res.body).length} chars): ${clean(res.body)}`;
                continue;
            }
            const received = {};
            const others = [];
            for (const [key, value] of Object.entries(seen)) {
                const name = key.toLowerCase();
                if (!WATCH.includes(name)) {
                    others.push(name);
                    continue;
                }
                const sent = sentByName[name];
                const shown = safe(String(value), sent);
                received[name] =
                    sent === undefined
                        ? { value: shown }
                        : {
                              ours: parts(String(value)).includes(sent),
                              value: shown,
                          };
            }
            for (const name of Object.keys(sentByName)) {
                if (!received[name]) received[name] = "absent";
            }
            out.received = received;
            out.otherHeaderNames = others.sort();
        }
        return result;
    },
}));
```

## Results

```json
{
    "Content-Length": {
        "code": 200,
        "ms": 28,
        "otherHeaderNames": [
            "accept",
            "accept-encoding",
            "user-agent",
            "x-forwarded-proto"
        ],
        "received": {
            "content-length": "absent",
            "host": {
                "value": "<other value, 16 chars>"
            },
            "x-bps9-control": {
                "ours": true,
                "value": "bps9-control"
            }
        },
        "sent": ["Content-Length", "X-Bps9-Control"]
    },
    "Host": {
        "code": 200,
        "ms": 29,
        "otherHeaderNames": [
            "accept",
            "accept-encoding",
            "user-agent",
            "x-forwarded-proto"
        ],
        "received": {
            "host": {
                "ours": false,
                "value": "<other value, 16 chars>"
            },
            "x-bps9-control": {
                "ours": true,
                "value": "bps9-control"
            }
        },
        "sent": ["Host", "X-Bps9-Control"]
    },
    "baseline": {
        "code": 200,
        "ms": 131,
        "otherHeaderNames": [
            "accept",
            "accept-encoding",
            "user-agent",
            "x-forwarded-proto"
        ],
        "received": {
            "host": {
                "value": "<other value, 16 chars>"
            },
            "x-bps9-control": {
                "ours": true,
                "value": "bps9-control"
            }
        },
        "sent": ["X-Bps9-Control"]
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    }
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
        "after": 4930,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

The control header `X-Bps9-Control` arrived with our value on every call, and every call returned 200 without throwing, so the echo shows what NetSuite sent. The echo saw the same other header names in the baseline and the case (`accept`, `accept-encoding`, `user-agent`, `x-forwarded-proto`) and the same 16-character `Host`, the echo's own name.

- **`Host` is discarded.** We sent `bps9-host.invalid`, a name that cannot resolve; the request still reached the echo, which saw its own host (`ours: false`, the same 16 characters as the baseline). So the value was used neither for routing nor in the header.
- **`Content-Length` is discarded.** Our `0` did not arrive. A GET has no body, so a client could leave the header out anyway; either way the value had no effect.

The probe has no expected output: each call's `ms` changes on every run.

## Decision

- With [https-request-headers-harmless](https-request-headers-harmless.md), `https.request` (method GET) discards all seven headers `noBlockedHttpsHeader` reports and passes `JSESSIONID` (C-048). The rule stays `error` for the seven; see that page for what changed.
