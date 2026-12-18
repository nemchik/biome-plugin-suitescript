# `email.send` with a scalar `cc` or `bcc`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/email-send-scalar-cc.js](../../../verification/probes/email-send-scalar-cc.js)
- **Contradictions settled:** none
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * Does `email.send` reject a scalar `cc` or `bcc`? Oracle's method page and
 * the type definitions require an array; the type definitions repository's
 * `email-send-recipients` verification saw a single id or address throw
 * `WRONG_PARAMETER_TYPE` ("options.cc is expected as Array"). A rule for a
 * scalar where an array is required is `error` (spec #192, user story 75);
 * this confirms the result in our batch.
 *
 * Only the scalar cases run, each expected to throw before any mail goes out.
 * If one is accepted, one message is sent to the user the probe runs as (the
 * author and the only recipient, by internal id, so no address is in this
 * file), with the run's scratch prefix in the subject. No array control is
 * sent: the other repository's run already showed arrays accepted.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule requireArrayOption
 */
define(["N/email", "N/runtime"], (email, runtime) => ({
    run(_params, context) {
        const result = {};
        const t = (key, fn) => {
            try {
                fn();
                result[key] = "accepted (one message sent to the running user)";
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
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
        const user = runtime.getCurrentUser().id;
        result["running user id is a number"] = typeof user === "number";
        const send = (extra) => () =>
            email.send({
                author: user,
                body: "suitescript-verify probe email-send-scalar-cc: safe to delete",
                recipients: [user],
                subject: `${context.scratch.prefix}email-send-scalar-cc`,
                ...extra,
            });
        t("cc: id (scalar)", send({ cc: user }));
        t("bcc: id (scalar)", send({ bcc: user }));
        return result;
    },
}));
```

## Results

```json
{
    "bcc: id (scalar)": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: options.bcc is expected as Array. ",
    "cc: id (scalar)": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: options.cc is expected as Array. ",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "running user id is a number": true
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
        "after": 4960,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Confirmed. A single id passed as `cc` or `bcc` throws `WRONG_PARAMETER_TYPE: Wrong parameter type: options.cc is expected as Array.` (and the same for `bcc`). The check comes before anything is sent: no message reached the running user. This matches Oracle's method page and the type definitions, which type both options as arrays, and the type definitions repository's [`email-send-recipients`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/email-send-recipients.md) verification. No array control ran: that repository already showed arrays accepted, and a control would send real mail.

## Decision

The call throws, so `requireArrayOption` keeps `error` in `recommended` for `email.send` `cc` and `bcc`. Its source comment now cites this page next to the other repository's.
