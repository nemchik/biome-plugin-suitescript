# A Suitelet cannot set `Server`: the refusal comes back as `SSS_INVALID_HEADER`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner)
- **Probe:** [verification/probes/suitelet-blocked-header-control.js](../../../verification/probes/suitelet-blocked-header-control.js)
- **Script type:** Suitelet
- **Contradictions settled:** none (control for C-018)
- **Issue:** [#231](https://github.com/nemchik/biome-plugin-suitescript/issues/231)

## Test

```js
/**
 * Control for suitelet-hsts-header: `Server` is on Oracle's Suitelet response
 * header blocklist, and the source of no contradiction. If setting it comes
 * back as `THROWS: SSS_INVALID_HEADER`, the host's replay surfaces a refusal,
 * so an HSTS result without `THROWS` means NetSuite accepted the call.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @rule noBlockedResponseHeader
 */
define([], () => ({
    run(_params, { response }) {
        response.setHeader({ name: "Server", value: "probe" });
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

## Explanation

`Server` is on Oracle's Suitelet response header blocklist, and setting it threw `SSS_INVALID_HEADER: One or more headers are not valid.` So a refusal surfaces through the runner's Suitelet host as a `THROWS` result, and a header probe that returns no `THROWS` means NetSuite accepted the call. It confirms Oracle's blocklist for `Server` and gives [suitelet-hsts-header](suitelet-hsts-header.md) its baseline.

## Decision

`noBlockedResponseHeader` keeps `Server` and stays `error` in `recommended`; its source comment and the README cite this page with the HSTS one. No other changes.
