# What a Suitelet writes when it writes a caught SuiteScriptError

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner), once per `kind`
- **Script type:** Suitelet
- **Probe:** [verification/probes/suitelet-write-error.js](../../../verification/probes/suitelet-write-error.js)
- **Contradictions settled:** none
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1.

## Test

```js
/**
 * What reaches a Suitelet's response body when it writes a caught
 * SuiteScriptError (#234)? noStackInResponse reports a `.stack` read inside
 * `response.write`; this shows whether writing the bare error leaks the stack
 * as well. It catches a real platform error (`search.create` with a record
 * type that does not exist throws `INVALID_RCRD_TYPE`, as the package guide
 * records) and writes it one way per run, chosen by `kind`:
 *
 * - `bare`: `response.write(e)`, the error as the options argument;
 * - `string`: `response.write(String(e))`, the control;
 * - `output`: `response.write({ output: e })`.
 *
 * One way per run because the host replays each recorded call on the real
 * response with the same argument, and a refused call ends the replay. It
 * writes its own response, so `run` reports the body (or `THROWS` when the
 * real response refuses the call). The error is the platform's own, so the
 * body names no record and holds no id.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @param kind ^(bare|string|output)$
 * @rule noStackInResponse
 */
define(["N/search"], (search) => ({
    run({ kind }, { response }) {
        let caught;
        try {
            search.create({ type: "customrecord_bps_probe_missing_type" });
        } catch (e) {
            caught = e;
        }
        if (!caught) {
            response.write({ output: "search.create did not throw" });
            return;
        }
        if (kind === "bare") response.write(caught);
        else if (kind === "string") response.write(String(caught));
        else response.write({ output: caught });
    },
}));
```

## Results

`--param kind=bare` (`response.write(e)`):

```json
"THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: output is expected as null. "
```

`--param kind=output` (`response.write({ output: e })`):

```json
"THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: output is expected as null. "
```

`--param kind=string` (`response.write(String(e))`), the response the probe wrote:

```json
{
    "body": "{\"type\":\"error.SuiteScriptError\",\"name\":\"INVALID_RCRD_TYPE\",\"message\":\"The record type [CUSTOMRECORD_BPS_PROBE_MISSING_TYPE] is invalid.\",\"id\":\"\",\"stack\":[\"Error\\n    at Object.run (/SuiteScripts/suitescript-verify/probes/suitelet-write-error.js:28:14)\\n    at Object.onRequest (/SuiteScripts/suitescript-verify/suitelet.js:402:24)\"],\"cause\":{\"type\":\"internal error\",\"code\":\"INVALID_RCRD_TYPE\",\"details\":\"The record type [CUSTOMRECORD_BPS_PROBE_MISSING_TYPE] is invalid.\",\"userEvent\":null,\"stackTrace\":[\"Error\\n    at Object.run (/SuiteScripts/suitescript-verify/probes/suitelet-write-error.js:28:14)\\n    at Object.onRequest (/SuiteScripts/suitescript-verify/suitelet.js:402:24)\"],\"notifyOff\":false},\"notifyOff\":false,\"userFacing\":true}",
    "headers": {
        "content-type": "text/plain;charset=utf-8"
    },
    "status": 200
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output; the same in all three runs):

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

**A bare error is refused.** `response.write(e)` and `response.write({ output: e })` both threw `WRONG_PARAMETER_TYPE: Wrong parameter type: output is expected as null.` (the message's wording, "as null", is NetSuite's). `write` takes only a string as `output`, so a caught error passed as is never reaches the client: the Suitelet fails instead.

**A string of the error carries its stack.** `response.write(String(e))` wrote the error's full JSON with status 200: `type`, `name`, `message`, `id`, a `stack` array with the script file paths and line numbers (`/SuiteScripts/suitescript-verify/probes/suitelet-write-error.js:28:14`), and a `cause` whose `stackTrace` repeats them, plus `notifyOff` and `userFacing`. So a SuiteScriptError's string form is the same JSON `JSON.stringify(e)` gives ([error-serialisation](error-serialisation.md)), not just its message. A template literal (`${e}`) or `"..." + e` turns the error into a string the same way, by the language's rules; only `String(e)` was run. Later (#317): all three forms and `e.toString()` were run in a RESTlet and gave the same JSON ([error-string-forms](error-string-forms.md)).

This is exactly what Oracle's OWASP skill warns against ("Returning stack traces, internal IDs, script file paths ... in error responses gives attackers a map of the system").

The probe has no expected output: the body holds line numbers of the runner's own files, which change with the package.

## Decision

- `noStackInResponse` also reports a caught error turned into a string (`String(e)`, `${e}`, `"..." + e`) inside `response.write`/`writeLine` arguments in a Suitelet or RESTlet file (#192, maintainer decision 2), with its own message. It is reported only when written: a string returned from a RESTlet entry point is unverified and left alone. Later (#317): verified to carry the stack for a NetSuite error ([error-string-forms](error-string-forms.md)), so the rule reports it there too, and `e.toString()` in both places (#305).
- A bare error passed to `write` stays unreported: it throws, so nothing leaks.
