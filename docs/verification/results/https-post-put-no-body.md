# `https.post` and `https.put` without a `body` are not refused, plain or `.promise`: the host answers as it does with one

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-27
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/https-post-put-no-body.js](../../../verification/probes/https-post-put-no-body.js), run once with each value of `--param send`
- **Contradictions settled:** C-064 (with [https-post-no-body](https-post-no-body.md))
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * Do `https.post` and `https.put` refuse a call without `body` when the host can be
 * reached (C-064)? The type definitions and Oracle's pages require it, and both name
 * `SSS_MISSING_REQD_ARGUMENT` when it is missing. In https-post-no-body the host did
 * not resolve, so a check made after the host lookup would not have shown.
 *
 * THIS PROBE SENDS REQUESTS OUTSIDE NETSUITE, and only when asked:
 *
 * - `--param send=none` sends nothing. It runs only the calls without `url`.
 * - `--param send=plain` sends four requests: `https.post` and `https.put`, each with
 *   a body and without.
 * - `--param send=promise` sends four: the same with `https.post.promise` and
 *   `https.put.promise`.
 *
 * They all go to https://example.com/, a host reserved for examples, with no header of
 * ours and no account data, only the body `probe=1` where there is one. The answer is
 * reported as its status code or its error, never its body. Any status code means that
 * NetSuite did not refuse the call, whatever the code: the host may well refuse a POST
 * or a PUT.
 *
 * Controls: each call with a body, which shows that the host can be reached, and each
 * of the four functions without `url`, which cannot send anything and shows what a
 * missing argument looks like. `reading` starts with INCONCLUSIVE when a call without a
 * body fails and its control did too, or when the error is not about a missing argument.
 *
 * A request that hangs can lose the whole run: the result is sent once, at the end, the
 * host gives up after about 45 seconds, and the budget only stops the next request from
 * starting. A server script has no `setTimeout` to race a request against
 * (server-globals-browser-node). A run that times out may have sent its requests, and
 * a rerun sends them again.
 *
 * `@writes` because the package classes `N/https` as a writing module; the requests
 * leave nothing behind.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @param send ^(none|plain|promise)$
 * @contradiction C-064
 * @rule requireOptions
 */
define(["N/https"], (https) => ({
    async run({ send }) {
        const BUDGET_MS = 25000;
        const started = Date.now();
        const TARGET = "https://example.com/";
        const BODY = "probe=1";
        const FUNCTIONS = {
            plain: {
                "https.post": (options) => https.post(options),
                "https.put": (options) => https.put(options),
            },
            promise: {
                "https.post.promise": (options) => https.post.promise(options),
                "https.put.promise": (options) => https.put.promise(options),
            },
        };
        const attempt = async (call, options) => {
            if (Date.now() - started > BUDGET_MS) return "SKIPPED: out of time";
            try {
                const response = await call(options);
                return typeof response?.code === "number"
                    ? `status ${response.code}`
                    : `no status code, a value of type ${typeof response}`;
            } catch (e) {
                return `THROWS: ${e?.name}: ${String(e?.message).slice(0, 300)}`;
            }
        };
        const read = (without, control) => {
            if (without.startsWith("status"))
                return "not refused: the host answered";
            if (without.startsWith("THROWS: SSS_MISSING_REQD_ARGUMENT")) {
                return "refused: a missing argument";
            }
            return control.startsWith("status")
                ? "INCONCLUSIVE, no answer, and no error about a missing argument"
                : "INCONCLUSIVE, the control got no answer either";
        };
        const result = {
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
            send,
        };
        const all = { ...FUNCTIONS.plain, ...FUNCTIONS.promise };
        for (const [name, call] of Object.entries(all)) {
            result[name] = {
                "without url (control)": await attempt(call, { body: BODY }),
            };
        }
        for (const [name, call] of Object.entries(FUNCTIONS[send] ?? {})) {
            const out = result[name];
            const control = await attempt(call, { body: BODY, url: TARGET });
            const without = await attempt(call, { url: TARGET });
            out["with a body (control)"] = control;
            out["without body"] = without;
            out.reading = read(without, control);
        }
        return result;
    },
}));
```

## Results

`--param send=none`:

```json
{
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "https.post": {
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "https.post.promise": {
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "https.put": {
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "https.put.promise": {
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "send": "none"
}
```

`--param send=plain`:

```json
{
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "https.post": {
        "reading": "not refused: the host answered",
        "with a body (control)": "status 405",
        "without body": "status 405",
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "https.post.promise": {
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "https.put": {
        "reading": "not refused: the host answered",
        "with a body (control)": "status 405",
        "without body": "status 405",
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "https.put.promise": {
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "send": "plain"
}
```

`--param send=promise`:

```json
{
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "https.post": {
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "https.post.promise": {
        "reading": "not refused: the host answered",
        "with a body (control)": "status 405",
        "without body": "status 405",
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "https.put": {
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "https.put.promise": {
        "reading": "not refused: the host answered",
        "with a body (control)": "status 405",
        "without body": "status 405",
        "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "send": "promise"
}
```

Usage (governance units remaining before and after each run; information only, never part of the expected output):

`--param send=none`:

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4960,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

`--param send=plain`:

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

`--param send=promise`:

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

| Function             | Without `url` (control)     | With a `body` (control) | Without `body` |
| -------------------- | --------------------------- | ----------------------- | -------------- |
| `https.post`         | `SSS_MISSING_REQD_ARGUMENT` | status 405              | status 405     |
| `https.put`          | `SSS_MISSING_REQD_ARGUMENT` | status 405              | status 405     |
| `https.post.promise` | `SSS_MISSING_REQD_ARGUMENT` | status 405              | status 405     |
| `https.put.promise`  | `SSS_MISSING_REQD_ARGUMENT` | status 405              | status 405     |

The type definitions and Oracle's pages for [`https.post`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4567628658.html) and [`https.put`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4567627984.html) require `body`, and say that a call without it throws `SSS_MISSING_REQD_ARGUMENT`. It does not: the call returned the host's status. A missing `url` does throw that error, so the check exists and does not cover `body`.

Status 405 (Method Not Allowed) is the host's answer to the method, and it is the same with a `body`. So these runs show only that NetSuite does not refuse the call. Not tested:

- a host that accepts a POST or a PUT, and so what NetSuite sends as the body when there is none;
- script types other than a RESTlet. [https-post-no-body](https-post-no-body.md) saw no missing-argument error for `https.post` in a Suitelet and a client script either, with a host that does not resolve.

`N/http` differs: `http.post` and `http.put` without a `body` throw `SSS_MISSING_REQD_ARGUMENT` ([require-options-missing-writing](require-options-missing-writing.md)).

There is no `https-post-put-no-body.expect.json`: the output depends on the `send` parameter, and the status comes from a host outside NetSuite.

## Decision

C-064 is verified: `body` is not required for the call to be made. No rule was changed with this page. Linting the shapes with the built rules shows that [`requireOptions`](../../rules/requireOptions.md) reports all four calls without a `body` as an error ("needs the 'body' option"), which are false reports, as far as the call goes. The maintainer decided on 2026-12-27 to fix this in 3.0. Its reports on `http.post` and `http.put` are right.

The comment and the page of `requireOptions` still call these functions unverified; they are to be updated with the change to the rule. `noUnknownOptions` reports none of these calls.
