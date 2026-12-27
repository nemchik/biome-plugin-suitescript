# In a 2.1 Suitelet and client script, `https.post()` to a host that does not resolve throws `SSS_UNKNOWN_HOST` without a `body` too, not a missing-argument error

- **NetSuite version:** 2026.2
- **Account type:** sandbox (the "Execute SuiteScript 2.x Server Scripts as" preferences were not read in this check)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1; the Suitelet was opened once with a same-origin request in the logged-in browser, and the client script ran twice in Chrome, with the same output, on the create page of a custom record type made for the check
- **Script type:** Suitelet, client script
- **Contradictions settled:** none on its own, because the target host does not exist; C-064 was settled later by [https-post-put-no-body](https-post-put-no-body.md)
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

The type definitions require `body` in the options of `https.post()` and say that it throws `SSS_MISSING_REQD_ARGUMENT` "if options.body or options.url is not specified". Oracle's page marks `options.body` "required" and gives the same error. `requireOptions` reports a missing `body` as an `error`. This page asks whether the call fails for that reason.

## Test

The Suitelet. The host is under `.invalid`, a name reserved never to resolve. Network traffic was not captured:

```js
/**
 * Hand check: https.post without a body on the server.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/https"], (https) => {
    const attempt = async (fn) => {
        try {
            const r = await fn();
            return (
                "returned " + typeof r + (r && r.code ? " code " + r.code : "")
            );
        } catch (e) {
            return "THROWS: " + e.name + ": " + e.message;
        }
    };
    const url = "https://example.invalid/";
    const CASES = {
        "a body (control)": () => https.post({ url, body: "x" }),
        "an empty body": () => https.post({ url, body: "" }),
        "body undefined": () => https.post({ url, body: undefined }),
        "no body": () => https.post({ url }),
        "no url (control for a missing argument)": () =>
            https.post({ body: "x" }),
        "promise, a body (control)": () =>
            https.post.promise({ url, body: "x" }),
        "promise, no body": () => https.post.promise({ url }),
    };
    const runAll = async () => {
        const out = {};
        for (const name of Object.keys(CASES))
            out[name] = await attempt(CASES[name]);
        return out;
    };
    return {
        async onRequest(context) {
            context.response.write(JSON.stringify(await runAll()));
        },
    };
});
```

The client script has the same `attempt`, `url`, `CASES` and `runAll`. Its entry point starts them and logs the result:

```js
return {
    pageInit() {
        window.bpsev4 = window.bpsev4 || {};
        window.bpsev4.cs_https = "running";
        runAll().then((out) => {
            window.bpsev4.cs_https = JSON.stringify(out);
            console.log("bpsev4 cs_https ran: " + window.bpsev4.cs_https);
        });
    },
};
```

## Results

The same in the Suitelet and in the client script:

| Call                             | Throws                      |
| -------------------------------- | --------------------------- |
| `post`, a body (control)         | `SSS_UNKNOWN_HOST`          |
| `post`, an empty body            | `SSS_UNKNOWN_HOST`          |
| `post`, `body: undefined`        | `SSS_UNKNOWN_HOST`          |
| `post`, no `body`                | `SSS_UNKNOWN_HOST`          |
| `post`, no `url` (control)       | `SSS_MISSING_REQD_ARGUMENT` |
| `post.promise`, a body (control) | `SSS_UNKNOWN_HOST`          |
| `post.promise`, no `body`        | `SSS_UNKNOWN_HOST`          |

The two messages:

```text
SSS_UNKNOWN_HOST: The host you requested https://example.invalid/ is unknown or cannot be found.
SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url
```

## Explanation

Without a `body` the call fails on the unknown host, exactly as it does with one. Without a `url` it fails on the missing argument. So before the host lookup fails, a missing `body` is not refused the way a missing `url` is.

Whether a reachable host changes that is not shown here: every call with a `url` stopped at the host name, so a check that comes after the lookup would not show.

Not tested: a host that can be reached, `https.put()`, `N/http`, other script types, and 2.0 or 2.x.

Settled since (2026-12-27): in a RESTlet, with a host that can be reached, `https.post()` and `https.put()` without a `body` are not refused either ([https-post-put-no-body](https-post-put-no-body.md)).

## Decision

No rule was changed with this page. The error that both sources give for a missing `body` did not appear before the host lookup failed, so `requireOptions` has no verified failure behind its report on `https.post()`. Whether `body` becomes a requirement gap in `scripts/typings-gaps.ts`, as `params` of `url.format` did (C-056), is the maintainer's decision. The call to a host that can be reached, which was to settle it first, has run since ([https-post-put-no-body](https-post-put-no-body.md)).

## Cleanup

Every script record with its deployment, the custom record type, every file and the folder were deleted the same day, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, record type, file or folder with the check's prefix. No setting was changed.
