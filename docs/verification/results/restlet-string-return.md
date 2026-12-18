# What a SuiteScript 2.0 and a 2.1 RESTlet send for a returned string

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** hand check, not a runner probe: a 2.0 and a 2.1 RESTlet deployed by `suitecloud project:deploy` of an SDF project (script and deployment objects, status Testing), called with a same-origin `fetch` from the browser console of a logged-in NetSuite page
- **Script type:** RESTlet
- **Contradictions settled:** C-029
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0 and "Execute SuiteScript 2.0 Server Scripts as 2.1" was unchecked, so the 2.0-tagged script ran as 2.0. Its `engine` answer confirmed it: `toSource` a function, `Promise` undefined (Rhino); the 2.1 script reported `Promise` a function and no `toSource`.

## Test

The 2.0 RESTlet:

```js
/**
 * D-11 and C-029 (#223): does a 2.0 RESTlet wrap its return value in
 * JSON.stringify (so a returned JSON string arrives double-encoded)? The 2.0
 * half; bps_probe_rl21.js is the same in 2.1. The `kind` (a GET parameter, or
 * the POST body: {"kind": ...} as JSON or the bare word as text/plain) picks
 * the return value. ECMAScript 5 on purpose (D-15).
 *
 * @NApiVersion 2.0
 * @NScriptType Restlet
 */
define([], function () {
    function engine() {
        var toSource = typeof Object.prototype.toSource;
        var promise = typeof Promise;
        var guess = "unknown";
        if (toSource === "function") guess = "2.0";
        else if (promise === "function") guess = "2.1";
        return {
            graal: typeof Graal,
            guess: guess,
            promise: promise,
            toSource: toSource,
        };
    }
    function answer(kind) {
        if (kind === "json") return JSON.stringify({ name: "jane" });
        if (kind === "plain") return "flower";
        if (kind === "object") return { name: "jane" };
        if (kind === "engine") return engine();
        return "unknown kind";
    }
    function kindOf(body) {
        if (body && typeof body === "object") return body.kind;
        return String(body);
    }
    return {
        get: function (params) {
            return answer(params.kind);
        },
        post: function (body) {
            return answer(kindOf(body));
        },
    };
});
```

The 2.1 RESTlet, the same answers:

```js
/**
 * D-11 and C-029 (#223): the 2.1 half of bps_probe_rl20.js, same answers.
 *
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define([], () => {
    const engine = () => ({
        graal: typeof Graal,
        guess:
            typeof Object.prototype.toSource === "function"
                ? "2.0"
                : typeof Promise === "function"
                  ? "2.1"
                  : "unknown",
        promise: typeof Promise,
        toSource: typeof Object.prototype.toSource,
    });
    const answer = (kind) => {
        if (kind === "json") return JSON.stringify({ name: "jane" });
        if (kind === "plain") return "flower";
        if (kind === "object") return { name: "jane" };
        if (kind === "engine") return engine();
        return "unknown kind";
    };
    const kindOf = (body) =>
        body && typeof body === "object" ? body.kind : String(body);
    return {
        get: (params) => answer(params.kind),
        post: (body) => answer(kindOf(body)),
    };
});
```

Each was called with `GET ...&kind=<kind>` and with `POST` of `{"kind": "<kind>"}` (as `application/json`) or the bare word (as `text/plain`), for each kind (`json`, `plain`, `object`) and each request `Content-Type` (`application/json`, `text/plain`), recording the status, the response content type and the raw body. The calls came from a console snippet that resolved each deployment's URL with `N/url` `resolveScript` and called it with `fetch(url, { credentials: "same-origin" })`.

## Results

GET and POST gave the same bodies. Raw response bodies:

| Returned value                     | Request `Content-Type` | 2.0                                                                                                                                       | 2.1                                                                             |
| ---------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `JSON.stringify({ name: "jane" })` | `application/json`     | `"{\"name\":\"jane\"}"` (double-encoded)                                                                                                  | `{"name":"jane"}`                                                               |
| `"flower"`                         | `application/json`     | `"flower"` (JSON-quoted)                                                                                                                  | `flower`                                                                        |
| either string                      | `text/plain`           | raw, as returned                                                                                                                          | raw, as returned                                                                |
| `{ name: "jane" }`                 | `application/json`     | `{"name":"jane"}`                                                                                                                         | `{"name":"jane"}`                                                               |
| `{ name: "jane" }`                 | `text/plain`           | 400 `INVALID_RETURN_DATA_FORMAT` "Invalid data format. You should return text." (the message wraps a whole serialised `SuiteScriptError`) | 400 `INVALID_RETURN_DATA_FORMAT` "Invalid data format. You should return text." |

## Explanation

A 2.0 RESTlet called with `Content-Type: application/json` JSON-encodes a returned string once more: a returned `JSON.stringify(x)` reaches the caller as a JSON string literal holding the JSON text, and a plain string arrives in quotes. A 2.1 RESTlet sends a returned string as is. With `text/plain` both send the string raw, and a returned object is sent as JSON by both (or rejected by both under `text/plain`).

Oracle's [String Differences for RESTlet Post Method](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526606165.html) says 2.0 adds `JSON.stringify` to the returned value and 2.1 does not: that is what happens for a JSON request, for GET as well as POST. [RESTlet Return Type Difference](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159709238413.html) says 2.0 returns a string where 2.1 returns an object: the bodies differ only by that extra encoding, and a returned object is the same in both (C-029; D-11 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)).

## Decision

`noRestletStringReturn` ships as `error` in `recommended` (#239). In a file tagged `@NApiVersion 2.0` or `2.x` that declares `@NScriptType Restlet`, it reports an entry point (`get`, `post`, `put`, `delete`) that returns a string: a string literal, a template literal or a `JSON.stringify(...)` call. When the file is retagged 2.1, or the 2028.1 default runs it as 2.1, JSON callers silently get a different body. In a 2.1 file returning a string is the normal idiom, so the rule stays silent there. C-029 is verified.
