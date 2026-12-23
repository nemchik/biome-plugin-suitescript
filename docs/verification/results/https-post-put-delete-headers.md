# Headers Oracle lists as discarded from `https.post`, `https.put` and `https.delete` requests

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/https-post-put-delete-headers.js](../../../verification/probes/https-post-put-delete-headers.js)
- **Contradictions settled:** none
- **Issue:** [#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317) (spec [#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305))

## Test

```js
/**
 * Do `https.post`, `https.put` and `https.delete` discard the headers Oracle
 * lists as blocked, as `https.get`, `https.request` and `https.requestSuitelet`
 * do (https-get-headers-harmless and the pages beside it)?
 * `noBlockedHttpsHeader` reports the seven headers for every method, and these
 * three were untested. One method per run (`--param method=post`). Each run sends
 * four requests with dummy values to a public echo service: Connection, Trailer,
 * Upgrade and Via together, then Host, Content-Length and Transfer-Encoding each
 * on its own, since those can change where a request goes or how it is framed.
 * Every request also carries `X-Ssv-Control`, whose arrival shows that headers
 * get through and that the echo answered this request.
 *
 * For each request: whether it threw, the status code, and what the echo got for
 * each header sent: `ours`, `another value` (with its length only) or `absent`.
 * A proxy between NetSuite and the echo may strip hop-by-hop headers, so an
 * absent header shows the value had no effect, not which layer removed it.
 * The echo rate-limits: leave a minute between runs.
 *
 * `@writes` because the package classes `N/https` as a writing module; the
 * requests leave nothing behind.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @param method ^(post|put|delete)$
 * @rule noBlockedHttpsHeader
 */
define(["N/https"], (https) => ({
    run({ method }) {
        const CONTROL = ["X-Ssv-Control", "ssv-control"];
        const CASES = {
            "Connection, Trailer, Upgrade, Via": {
                Connection: "ssv-connection",
                Trailer: "X-Ssv-Trailer",
                Upgrade: "ssv-upgrade",
                Via: "1.0 ssv-via",
            },
            "Content-Length": { "Content-Length": "3" },
            Host: { Host: "ssv-host.invalid" },
            "Transfer-Encoding": { "Transfer-Encoding": "chunked" },
        };
        const clean = (text) =>
            String(text)
                .replace(/<[^>]*>/g, " ")
                .replace(/https?:\/\/\S+/g, "<URL>")
                .replace(/\d{5,}/g, "<N>")
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 200);
        const send = (headers) => {
            const request = {
                headers,
                url: `https://postman-echo.com/${method}`,
            };
            // https.delete takes no body.
            if (method !== "delete") request.body = "ssv probe body";
            return https[method](request);
        };
        const result = { method };
        for (const [label, sent] of Object.entries(CASES)) {
            const headers = { [CONTROL[0]]: CONTROL[1], ...sent };
            const out = {};
            result[label] = out;
            let response;
            try {
                response = send(headers);
            } catch (e) {
                out.threw = `${e?.name}: ${clean(e?.message)}`;
                continue;
            }
            out.code = response.code;
            let seen;
            try {
                seen = JSON.parse(response.body)?.headers;
            } catch (_e) {
                seen = undefined;
            }
            if (!seen || typeof seen !== "object") {
                out.body = `no headers in the body (${String(response.body).length} characters): ${clean(response.body)}`;
                continue;
            }
            const arrived = new Map(
                Object.entries(seen).map(([name, value]) => [
                    name.toLowerCase(),
                    String(value),
                ]),
            );
            out.received = {};
            for (const [name, value] of Object.entries(headers)) {
                const got = arrived.get(name.toLowerCase());
                out.received[name] =
                    got === undefined
                        ? "absent"
                        : got
                                .split(",")
                                .map((part) => part.trim())
                                .includes(value)
                          ? "ours"
                          : `another value, ${got.length} characters`;
            }
        }
        return result;
    },
}));
```

## Results

One run per method. `--param method=post`:

```json
{
    "Connection, Trailer, Upgrade, Via": {
        "code": 200,
        "received": {
            "Connection": "absent",
            "Trailer": "absent",
            "Upgrade": "absent",
            "Via": "absent",
            "X-Ssv-Control": "ours"
        }
    },
    "Content-Length": {
        "code": 200,
        "received": {
            "Content-Length": "another value, 2 characters",
            "X-Ssv-Control": "ours"
        }
    },
    "Host": {
        "code": 200,
        "received": {
            "Host": "another value, 16 characters",
            "X-Ssv-Control": "ours"
        }
    },
    "Transfer-Encoding": {
        "code": 200,
        "received": {
            "Transfer-Encoding": "absent",
            "X-Ssv-Control": "ours"
        }
    },
    "method": "post"
}
```

`--param method=put`:

```json
{
    "Connection, Trailer, Upgrade, Via": {
        "code": 200,
        "received": {
            "Connection": "absent",
            "Trailer": "absent",
            "Upgrade": "absent",
            "Via": "absent",
            "X-Ssv-Control": "ours"
        }
    },
    "Content-Length": {
        "code": 200,
        "received": {
            "Content-Length": "another value, 2 characters",
            "X-Ssv-Control": "ours"
        }
    },
    "Host": {
        "code": 200,
        "received": {
            "Host": "another value, 16 characters",
            "X-Ssv-Control": "ours"
        }
    },
    "Transfer-Encoding": {
        "code": 200,
        "received": {
            "Transfer-Encoding": "absent",
            "X-Ssv-Control": "ours"
        }
    },
    "method": "put"
}
```

`--param method=delete`:

```json
{
    "Connection, Trailer, Upgrade, Via": {
        "code": 200,
        "received": {
            "Connection": "absent",
            "Trailer": "absent",
            "Upgrade": "absent",
            "Via": "absent",
            "X-Ssv-Control": "ours"
        }
    },
    "Content-Length": {
        "code": 200,
        "received": {
            "Content-Length": "absent",
            "X-Ssv-Control": "ours"
        }
    },
    "Host": {
        "code": 200,
        "received": {
            "Host": "another value, 16 characters",
            "X-Ssv-Control": "ours"
        }
    },
    "Transfer-Encoding": {
        "code": 200,
        "received": {
            "Transfer-Encoding": "absent",
            "X-Ssv-Control": "ours"
        }
    },
    "method": "delete"
}
```

Usage (the same in all three runs; governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4920,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Every request returned 200, none threw, and the control header arrived each time, so the echo shows what NetSuite sent. The three methods gave the same result except for `Content-Length`.

- **Connection, Trailer, Upgrade, Via and Transfer-Encoding** did not arrive. A proxy between NetSuite and the echo may strip such headers too, so "absent" shows the value had no effect, not which layer removed it.
- **Host** arrived with another value of 16 characters, the length of the echo's own name.
- **Content-Length** arrived with another value for `post` and `put`, two characters long, as the length of the 14-character body is. It was absent for `delete`, which sends no body.

So the seven headers have no effect here either, as Oracle says and as `https.get` showed ([https-get-headers-harmless](https-get-headers-harmless.md)). `JSESSIONID`, which passes through the other methods (C-048), was not sent.

There is no `https-post-put-delete-headers.expect.json`: the output depends on the `method` parameter.

## Decision

[`noBlockedHttpsHeader`](../../rules/noBlockedHttpsHeader.md) stays `error` for the seven headers, now verified for `post`, `put` and `delete` too. The `.promise` forms, `requestRestlet` and `requestSuiteTalkRest` are still untested. Its comment and page say so (#317).
