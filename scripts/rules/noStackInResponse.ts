import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noStackInResponse-suitelet.js", 8],
    ["noStackInResponse.js", 4],
    ["noStackInResponse-text.js", 7],
    ["noStackInResponse-text.ts", 2],
    ["noStackInResponse-tested.js", 7],
    ["noStackInResponse-methods.js", 23],
    ["noStackInResponse-untagged.js", 0],
    // A name that may hold N/log, in a file with its own define (#345).
    ["own-define-log-in-response.js", 1],
    ["r-server.js", 0],
    ["matrix-split-calls-response.js", 1],
    // An entry point returned, exported or set on `exports` under another name.
    ["entry-point-other-name-restlet.js", 1],
    ["matrix-renamed-restlet.js", 1],
    ["class-members-restlet.js", 1],
  ],
  description:
    "No stack trace sent to the client: a caught error's `.stack`, or the error as JSON or a string, in a Suitelet or RESTlet response",
  details: [
    "Reported inside `response.write`/`writeLine` arguments or returned from a RESTlet entry point: `.stack`, and `JSON.stringify(e)` of a caught error, which carries the stack (verified).",
    "Reported in the same places: a caught error turned into a string (`String(e)`, `e.toString()`, a template or `+`). For a NetSuite error that gives the same JSON, stack included; for a plain JavaScript error it gives only the name and message (verified). The rule can't tell which one was caught, so send `e.message`.",
    "Only files that declare `@NScriptType Suitelet` or `Restlet` are checked, not untagged ones.",
    "A caught error's string form is not reported when it is only tested (`e.toString() === 'x'`, `String(e).includes('x')`, `/x/.test(String(e))`, `.length`, a condition), used as a key or passed to a `log` method. What any other method returns is, such as `String(e).trim()` or `String(e).split('\\n')[0]`. `e.stack` and `JSON.stringify(e)` inside the response or the returned value are reported even when they are only logged or tested.",
    "Text stored in a variable first (`const text = String(e); return { text };`) is not followed.",
    "A RESTlet's function is checked when its own name is an entry point's (`get`, `post`, `put`, `delete`) or the module returns, exports or sets it under one, such as `doGet` in `return { get: doGet }`. One that reaches the module through a call (`get: wrap(doGet)`) or another object is not followed. That NetSuite reads `exports` is verified for a Suitelet and a scheduled script; for a RESTlet it is inferred from those.",
  ].join("\n\n"),
  preset: "recommended",
  sources: [owasp()],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
  verifications: [
    "error-serialisation",
    "suitelet-write-error",
    "error-string-forms",
    "unrunnable-entry-scripts",
  ],
} satisfies RuleData;
