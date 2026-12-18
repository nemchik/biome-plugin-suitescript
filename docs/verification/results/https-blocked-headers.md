# Headers Oracle lists as discarded from an `N/https` request, through `https.requestSuitelet`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: a Suitelet deployed with SuiteCloud `project:deploy` in a throwaway SDF project (status Testing), opened in the logged-in browser; it calls itself with `https.requestSuitelet` and its echo branch reports the headers it received. Everything was deleted afterwards
- **Script type:** Suitelet
- **Contradictions settled:** C-048 (for `https.requestSuitelet` only)
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's [N/https module page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html), "General Blocked HTTPS Headers": "certain headers cannot be set manually when using N/https module methods. If a script attempts to set values for any of the following headers, the values are discarded": Connection, Content-Length, Host, JSESSIONID, Trailer, Transfer-Encoding, Upgrade and Via. `noBlockedHttpsHeader` reports each as `error` (ADR 0013: a discarded header is a silent no-op).

A runner probe cannot test this: a Suitelet probe's request holds only its method and parameters, so no probe sees the headers that arrived. One hand-deployed Suitelet plays both sides instead.

## Test

`bps8_hdr.js`, deployed as `customscript_bps8_hdr` with one internal deployment `customdeploy_bps8_hdr` (Testing, log level Debug):

```js
/**
 * Hand check for noBlockedHttpsHeader (spec #192, batch 8). Oracle (N/https,
 * General Blocked HTTPS Headers): values set for these headers in N/https calls
 * "are discarded". Opened in the browser, this Suitelet calls itself once per
 * header, with that header and one allowed control header (X-Bps8-Control),
 * and shows what the echo side received. Called with bps8echo=T it is the echo
 * side: it answers with the watched headers it received (a value that is not
 * ours and holds a dot or a slash, such as the real host, is shown only by its
 * length) and the names of every other header.
 *
 * Parameters: how=requestSuitelet (default) or how=get (https.get on the
 * external deployment, part B only); only=<header name> to send one header.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/https", "N/runtime", "N/url"], (https, runtime, url) => {
    const SCRIPT = "customscript_bps8_hdr";
    const INTERNAL = "customdeploy_bps8_hdr";
    const EXTERNAL = "customdeploy_bps8_hdr_ext";
    const CONTROL = { name: "X-Bps8-Control", value: "bps8-control" };
    // Harmless ones first; the two that could make a server wait for a body last.
    const BLOCKED = [
        ["Connection", "bps8-connection"],
        ["Host", "bps8-host.invalid"],
        ["JSESSIONID", "bps8-jsessionid"],
        ["Trailer", "X-Bps8-Trailer"],
        ["Upgrade", "bps8-upgrade"],
        ["Via", "1.0 bps8-via"],
        ["Content-Length", "0"],
        ["Transfer-Encoding", "chunked"],
    ];
    const WATCH = [...BLOCKED.map(([n]) => n), CONTROL.name].map((n) =>
        n.toLowerCase(),
    );
    const safe = (v) =>
        /bps8/i.test(v) || /^[\w ,;=-]{0,40}$/.test(v)
            ? v
            : `<other value, ${v.length} chars>`;

    const echo = (request, response) => {
        const got = {};
        const others = new Set();
        for (const [key, value] of Object.entries(request.headers || {})) {
            const name = key.toLowerCase();
            if (!WATCH.includes(name)) {
                others.add(name);
                continue;
            }
            got[name] ??= [];
            const v = safe(String(value));
            if (!got[name].includes(v)) got[name].push(v);
        }
        response.setHeader({ name: "Content-Type", value: "application/json" });
        response.write(
            JSON.stringify({ got, otherHeaderNames: [...others].sort() }),
        );
    };

    const call = (how, headers, externalUrl) => {
        const started = Date.now();
        try {
            const res =
                how === "get"
                    ? https.get({ headers, url: `${externalUrl}&bps8echo=T` })
                    : https.requestSuitelet({
                          deploymentId: INTERNAL,
                          headers,
                          scriptId: SCRIPT,
                          urlParams: { bps8echo: "T" },
                      });
            let body;
            try {
                body = JSON.parse(res.body);
            } catch (e) {
                body = `not JSON (${String(res.body).length} chars): ${String(
                    res.body,
                )
                    .replace(/<script[\s\S]*?<\/script>/gi, " ")
                    .replace(/<style[\s\S]*?<\/style>/gi, " ")
                    .replace(/<[^>]+>/g, " ")
                    .replace(/https?:\/\/\S+/g, "<URL>")
                    .replace(/\d{5,}/g, "<N>")
                    .replace(/\s+/g, " ")
                    .trim()
                    .slice(0, 400)}`;
            }
            return { code: res.code, ms: Date.now() - started, echo: body };
        } catch (e) {
            return {
                ms: Date.now() - started,
                threw: `${e.name}: ${e.message}`,
            };
        }
    };

    return {
        onRequest({ request, response }) {
            if (request.parameters.bps8echo === "T")
                return echo(request, response);
            if (runtime.getCurrentScript().deploymentId === EXTERNAL) {
                response.write("echo only");
                return;
            }
            const how =
                request.parameters.how === "get" ? "get" : "requestSuitelet";
            const only = (request.parameters.only || "").toLowerCase();
            const out = {
                how,
                engine: {
                    promise: typeof Promise,
                    toSource: typeof Object.prototype.toSource,
                },
                cases: {},
            };
            let externalUrl;
            if (how === "get") {
                try {
                    externalUrl = url.resolveScript({
                        deploymentId: EXTERNAL,
                        returnExternalUrl: true,
                        scriptId: SCRIPT,
                    });
                } catch (e) {
                    out.resolve = `THROWS: ${e.name}: ${e.message}`;
                    response.write(JSON.stringify(out, null, 1));
                    return;
                }
            }
            out.cases.baseline = call(
                how,
                { [CONTROL.name]: CONTROL.value },
                externalUrl,
            );
            for (const [name, value] of BLOCKED) {
                if (only && only !== name.toLowerCase()) continue;
                out.cases[name] = {
                    sent: value,
                    ...call(
                        how,
                        { [CONTROL.name]: CONTROL.value, [name]: value },
                        externalUrl,
                    ),
                };
            }
            response.setHeader({ name: "Content-Type", value: "text/plain" });
            response.write(JSON.stringify(out, null, 1));
        },
    };
});
```

Part A: the internal deployment URL opened in the browser (`https.requestSuitelet`, every header, then a `baseline` call with only the control header, to see the platform's own values of the same names).

Part B (`https.get` to the same script's external URL): a second deployment `customdeploy_bps8_hdr_ext` was added (Available Without Login, Released, all roles; the script answers only the echo on it), then the internal URL was opened with `&how=get`.

## Results

Part A, condensed from the page's JSON (the engine was Graal: `promise` function, `toSource` undefined). Every case returned code 200 and nothing threw. Values not ours that contain a dot or a slash are shown only by length, as the script prints them. The names of the other headers the echo received were the same in every case: `accept`, `accept-encoding`, `akamai-grn`, `akamai-origin-hop`, `authorization`, `cache-control`, `cdn-loop`, `ns-client-ip`, `pragma`, `user-agent`, `x-advpf-parse-category`, `x-akamai-config-log-detail`, `x-akamai-edgescape`, `x-forwarded-for`, `x-forwarded-host`, `x-forwarded-port`, `x-forwarded-proto`, `x-forwarded-server`, `x-real-ip`.

- baseline, sent (control only): code 200, 194 ms; received `x-bps8-control` [bps8-control], `via` [`<other value, 35 chars>`], `host` [`<other value, 28 chars>`], `connection` [keep-alive].
- Connection, sent `bps8-connection`: code 200, 118 ms; received same as baseline.
- Host, sent `bps8-host.invalid`: code 200, 97 ms; received same as baseline.
- JSESSIONID, sent `bps8-jsessionid`: code 200, 90 ms; received `x-bps8-control` [bps8-control], **`jsessionid` [bps8-jsessionid]**, `via` [`<other value, 35 chars>`], `host` [`<other value, 28 chars>`], `connection` [keep-alive].
- Trailer, sent `X-Bps8-Trailer`: code 200, 100 ms; received same as baseline.
- Upgrade, sent `bps8-upgrade`: code 200, 98 ms; received same as baseline.
- Via, sent `1.0 bps8-via`: code 200, 103 ms; received same as baseline.
- Content-Length, sent `0`: code 200, 107 ms; received same as baseline (no `content-length` at all).
- Transfer-Encoding, sent `chunked`: code 200, 195 ms; received same as baseline.

Part B: every case returned code 500 with a body of 4763 characters reading "Notice Notice You do not have privileges to view this page". Opening the external URL directly in the browser (with `&bps8echo=T`) showed the same notice page, and the script's execution log had no rows: the external deployment was refused in this sandbox before the script ran. The external deployment was deleted right after (SuiteQL then found only `customdeploy_bps8_hdr`).

## Explanation

Through `https.requestSuitelet`, seven of the eight headers behave as Oracle says: the value we set never reached the target, which saw the platform's own `Host`, `Via` and `Connection` (identical to the baseline) and no `Trailer`, `Upgrade`, `Content-Length` or `Transfer-Encoding`. The `Host` case still reached the right Suitelet, so the value was not used for routing either. Nothing threw, so the discard is silent, as the rule's message says. Connection, Trailer, Upgrade, Transfer-Encoding and Via are hop-by-hop headers that a proxy in between may strip too (the echo's other headers show Akamai in the path), so "absent" shows the value had no effect, not which layer removed it; that is what the rule claims.

`JSESSIONID` is the exception: our value `bps8-jsessionid` arrived at the target unchanged. For `https.requestSuitelet` Oracle's list is wrong about this header (C-048). Whether the value has any effect on the target's session was not tested; it was passed through, not discarded.

Part B could not test `https.get` or `https.request`: the sandbox refuses the "available without login" deployment before the script runs, so there was no echo to call. Settled since by runner probes against a public echo service: `https.get` and `https.request` (method GET) behave the same, `JSESSIONID` passing and the other seven discarded ([https-get-headers-harmless](https-get-headers-harmless.md), [https-get-headers-host-length](https-get-headers-host-length.md), [https-get-headers-chunked](https-get-headers-chunked.md), [https-request-headers-harmless](https-request-headers-harmless.md), [https-request-headers-host-length](https-request-headers-host-length.md), [https-request-headers-chunked](https-request-headers-chunked.md)). `https.post`, `https.put`, `https.delete` and the other methods are untested.

## Decision

- `noBlockedHttpsHeader` stays `error` for the other seven headers. The maintainer decided to drop `JSESSIONID` from the rule: it is no longer reported (a test fixture checks that). The source comment cites this page: verified discarded for the seven through `https.requestSuitelet`, `JSESSIONID` passed through there (C-048). Later, the `https.get` and `https.request` pages above extended both to those methods.
- C-048 records the `JSESSIONID` result, verified for `https.requestSuitelet`.
- The README marks the other methods as unverified (since: verified for `https.requestSuitelet`, `https.get` and `https.request`; `https.post`, `https.put`, `https.delete` and the rest unverified).
- `automation.md` lessons 27 and 28 record why the external half could not run here, and lesson 28 how a public echo service then served as the target.
