# A missing required option throws, except `params` of `url.format`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/require-options-missing.js](../../../verification/probes/require-options-missing.js)
- **Contradictions settled:** [C-056](../contradictions.md#c-056)
- **Issue:** [#323](https://github.com/nemchik/biome-plugin-suitescript/issues/323), [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * Does a module function called without one of its required options throw
 * `SSS_MISSING_REQD_ARGUMENT` (#323)? `requireOptions` reports such a call as an
 * error. The type definitions say which options are required; that leaving one out
 * fails is verified for a few functions only (https-request-suitelet,
 * crypto-hmac-algorithms, server-promises-other-modules).
 *
 * For `record.load`, `search.create`, `search.lookupFields` and every function of
 * `N/render`, `N/url` and `N/format` that has a required option: one call with
 * all of them (the control), then one call per required option with only that one
 * left out. A call that is accepted is as much a result as an error: the rule
 * would then report code that works.
 *
 * Every call only reads or formats, and names a made-up record, so none can
 * write, send or delete, or mark a real transaction as printed, even if it
 * succeeds. A control on a made-up id may therefore fail, but on the record, not
 * on an argument. A result is reported by its type, and as text only where every
 * input is made up here.
 *
 * `LIST_CUSTJOB` VIEW is for the calls that name the customer type (the same set
 * as search-createcolumn-string, so no new execution role). The `N/render`
 * functions print transactions this role cannot see, so their controls may end in
 * a permission error.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission LIST_CUSTJOB VIEW
 * @rule requireOptions
 */
define(["N/format", "N/record", "N/render", "N/search", "N/url"], (
    format,
    record,
    render,
    search,
    url,
) => ({
    run() {
        const BUDGET_MS = 30000;
        const started = Date.now();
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

        const NO_SUCH_ID = 999999999;
        const XML =
            '<?xml version="1.0"?><!DOCTYPE pdf PUBLIC "-//big.faceless.org//report" "report-1.1.dtd"><pdf><body>probe</body></pdf>';
        // The function, all its required options, and whether its text may be shown.
        const CALLS = {
            "format.format": [
                (o) => format.format(o),
                { type: format.Type.CURRENCY, value: 1234.5 },
                true,
            ],
            "format.parse": [
                (o) => format.parse(o),
                { type: format.Type.FLOAT, value: "1234.5" },
                true,
            ],
            "record.load": [
                (o) => record.load(o),
                { id: NO_SUCH_ID, type: "customer" },
            ],
            "render.bom": [(o) => render.bom(o), { entityId: NO_SUCH_ID }],
            "render.glImpact": [
                (o) => render.glImpact(o),
                { internalId: NO_SUCH_ID },
            ],
            "render.mergeEmail": [
                (o) => render.mergeEmail(o),
                { templateId: NO_SUCH_ID },
            ],
            "render.packingSlip": [
                (o) => render.packingSlip(o),
                { entityId: NO_SUCH_ID },
            ],
            "render.pickingTicket": [
                (o) => render.pickingTicket(o),
                { entityId: NO_SUCH_ID },
            ],
            "render.statement": [
                (o) => render.statement(o),
                { entityId: NO_SUCH_ID },
            ],
            "render.transaction": [
                (o) => render.transaction(o),
                { entityId: NO_SUCH_ID },
            ],
            "render.xmlToPdf": [(o) => render.xmlToPdf(o), { xmlString: XML }],
            "search.create": [(o) => search.create(o), { type: "customer" }],
            "search.lookupFields": [
                (o) => search.lookupFields(o),
                { columns: ["isinactive"], id: NO_SUCH_ID, type: "customer" },
            ],
            "url.format": [
                (o) => url.format(o),
                { domain: "https://example.com", params: { probe: "1" } },
                true,
            ],
            "url.resolveDomain": [
                (o) => url.resolveDomain(o),
                { hostType: url.HostType.APPLICATION },
            ],
            "url.resolveRecord": [
                (o) => url.resolveRecord(o),
                { recordType: "customer" },
            ],
            "url.resolveScript": [
                (o) => url.resolveScript(o),
                {
                    deploymentId: "customdeploy_suitescript_verify_s0",
                    scriptId: "customscript_suitescript_verify_sl",
                },
            ],
            "url.resolveTaskLink": [
                (o) => url.resolveTaskLink(o),
                { id: "LIST_CUSTJOB" },
            ],
        };

        const describe = (value, show) => {
            if (value === null || value === undefined || value === "") {
                return `accepted, returned ${value === "" ? "an empty string" : value}`;
            }
            const shown = show ? `: ${String(value).slice(0, 80)}` : "";
            return `accepted, returned a value of type ${typeof value}${shown}`;
        };
        const clean = (text) =>
            String(text)
                .replace(/https?:\/\/[^\s/]+/g, "<host>")
                .replace(/[\w.-]+\.netsuite\.com/gi, "<host>")
                .replace(/\d{5,}/g, "<N>")
                .slice(0, 300);
        const call = (fn, options, show) => {
            if (Date.now() - started > BUDGET_MS) return "SKIPPED: out of time";
            try {
                return describe(fn(options), show);
            } catch (e) {
                return `THROWS: ${e?.name}: ${clean(e?.message)}`;
            }
        };
        for (const [name, [fn, complete, show]] of Object.entries(CALLS)) {
            const out = {
                "all required options (control)": call(fn, complete, show),
            };
            for (const option of Object.keys(complete)) {
                const { [option]: _left, ...rest } = complete;
                out[`without ${option}`] = call(fn, rest, show);
            }
            result[name] = out;
        }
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
    "format.format": {
        "all required options (control)": "accepted, returned a value of type string: 1,234.50",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: format: Missing a required argument: type",
        "without value": "THROWS: SSS_MISSING_REQD_ARGUMENT: format: Missing a required argument: value"
    },
    "format.parse": {
        "all required options (control)": "accepted, returned a value of type number: 1234.5",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: parse: Missing a required argument: type",
        "without value": "THROWS: SSS_MISSING_REQD_ARGUMENT: parse: Missing a required argument: value"
    },
    "record.load": {
        "all required options (control)": "THROWS: RCRD_DSNT_EXIST: That record does not exist.",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: load: Missing a required argument: id",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: load: Missing a required argument: type"
    },
    "render.bom": {
        "all required options (control)": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "without entityId": "THROWS: SSS_MISSING_REQD_ARGUMENT: render.transaction: Missing a required argument: options.entityId"
    },
    "render.glImpact": {
        "all required options (control)": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "without internalId": "THROWS: SSS_MISSING_REQD_ARGUMENT: render.glImpact: Missing a required argument: options.internalId"
    },
    "render.mergeEmail": {
        "all required options (control)": "THROWS: RCRD_DSNT_EXIST: That record does not exist.{1}",
        "without templateId": "THROWS: SSS_MISSING_REQD_ARGUMENT: render.doMergeEmail: Missing a required argument: options.templateId"
    },
    "render.packingSlip": {
        "all required options (control)": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "without entityId": "THROWS: SSS_MISSING_REQD_ARGUMENT: render.transaction: Missing a required argument: options.entityId"
    },
    "render.pickingTicket": {
        "all required options (control)": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "without entityId": "THROWS: SSS_MISSING_REQD_ARGUMENT: render.transaction: Missing a required argument: options.entityId"
    },
    "render.statement": {
        "all required options (control)": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "without entityId": "THROWS: SSS_MISSING_REQD_ARGUMENT: render.transaction: Missing a required argument: options.entityId"
    },
    "render.transaction": {
        "all required options (control)": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "without entityId": "THROWS: SSS_MISSING_REQD_ARGUMENT: render.transaction: Missing a required argument: options.entityId"
    },
    "render.xmlToPdf": {
        "all required options (control)": "accepted, returned a value of type object",
        "without xmlString": "THROWS: TypeError: execute on com.netledger.app.common.scripting.api.render.RenderApiCommonInterfaceV2.nlapiXMLToPDF failed due to: Cannot convert '{}'(language: JavaScript, type: Object) to Java type 'java.lang.String': Invalid or lossy primitive coercion."
    },
    "search.create": {
        "all required options (control)": "accepted, returned a value of type object",
        "without filters": "accepted, returned a value of type object",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: search.create: Missing a required argument: type"
    },
    "search.lookupFields": {
        "all required options (control)": "accepted, returned a value of type object",
        "without columns": "THROWS: SSS_MISSING_REQD_ARGUMENT: search.lookupFields: Missing a required argument: columns",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: search.lookupFields: Missing a required argument: id",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: search.lookupFields: Missing a required argument: type"
    },
    "url.format": {
        "all required options (control)": "accepted, returned a value of type string: https://example.com?probe=1",
        "without domain": "THROWS: TypeError: Cannot read property 'indexOf' of undefined",
        "without params": "accepted, returned a value of type string: https://example.com?"
    },
    "url.resolveDomain": {
        "all required options (control)": "accepted, returned a value of type string",
        "without hostType": "THROWS: INVALID_FLD_VALUE: You have entered an Invalid Field Value null for the following field: hostType"
    },
    "url.resolveRecord": {
        "all required options (control)": "accepted, returned a value of type string",
        "without recordType": "THROWS: INVALID_RCRD_TYPE: The record type [UNDEFINED] is invalid."
    },
    "url.resolveScript": {
        "all required options (control)": "accepted, returned a value of type string",
        "without deploymentId": "THROWS: SSS_INVALID_SCRIPTLET_ID: That Suitelet is invalid, disabled, or no longer exists.",
        "without scriptId": "THROWS: INVALID_ID: You have provided an invalid script id or internal id: null"
    },
    "url.resolveTaskLink": {
        "all required options (control)": "accepted, returned a value of type string",
        "without id": "THROWS: INVALID_TASK_ID: The task ID: null is not valid. Please refer to the documentation for a list of supported task IDs."
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_CUSTJOB": "VIEW"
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
        "after": 4924,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Every option the type definitions require was left out once, for `record.load`, `search.create`, `search.lookupFields` and the functions of `N/format`, `N/render` and `N/url` that have one. All but one of the calls threw, but not always `SSS_MISSING_REQD_ARGUMENT`:

| Function                                                                                           | Without a required option                      |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `format.format`, `format.parse`, `record.load`, `search.lookupFields`                              | `SSS_MISSING_REQD_ARGUMENT`, naming the option |
| `search.create` without `type`                                                                     | `SSS_MISSING_REQD_ARGUMENT`                    |
| `render.bom`, `glImpact`, `mergeEmail`, `packingSlip`, `pickingTicket`, `statement`, `transaction` | `SSS_MISSING_REQD_ARGUMENT`, naming the option |
| `render.xmlToPdf` without `xmlString`                                                              | `TypeError`                                    |
| `url.format` without `domain`                                                                      | `TypeError`                                    |
| `url.format` without `params`                                                                      | **accepted**, returned `https://example.com?`  |
| `url.resolveDomain` without `hostType`                                                             | `INVALID_FLD_VALUE`                            |
| `url.resolveRecord` without `recordType`                                                           | `INVALID_RCRD_TYPE`                            |
| `url.resolveScript` without `scriptId`                                                             | `INVALID_ID`                                   |
| `url.resolveScript` without `deploymentId`                                                         | `SSS_INVALID_SCRIPTLET_ID`                     |
| `url.resolveTaskLink` without `id`                                                                 | `INVALID_TASK_ID`                              |

- **`params` of `url.format` is not required.** The type definitions declare it so, as does Oracle's page (C-056). `requireOptions` followed them, so it reported a call that works.
- **The controls of `record.load` and of most `N/render` functions threw too**, since they name a record or template that does not exist, but with other errors (`RCRD_DSNT_EXIST`, `UNEXPECTED_ERROR`). The error without the option names the option, so the two are not the same failure.
- **The `without filters` line of `search.create`** is not an option the script lists. The script hands its options object to the control call and reads the object's keys afterwards, so `search.create` itself added `filters` to the object it was given. A second run gave the same output. `filters` is optional, and the call without it was accepted.

It ran in a RESTlet. There is no `require-options-missing.expect.json`.

## Decision

- [`requireOptions`](../../rules/requireOptions.md) stays an `error`: a call without a required option fails. Its comment and page name the functions tested, and no longer say that the error is always `SSS_MISSING_REQD_ARGUMENT`.
- `url.format` without `params` is a false report. Decided in #362: `requireOptions` no longer asks for that option; a requirement gap in `scripts/typings-gaps.ts` takes it out of the generated data.
- Every function not listed here or on the pages the rule cites stays unverified. More were tested on 2026-12-27: [require-options-missing-certificates](require-options-missing-certificates.md), [require-options-missing-more](require-options-missing-more.md), [require-options-missing-workbook](require-options-missing-workbook.md), [require-options-missing-writing](require-options-missing-writing.md).
