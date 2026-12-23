import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noStackInResponse-suitelet.js", 8],
    ["noStackInResponse.js", 4],
    ["noStackInResponse-text.js", 7],
    ["noStackInResponse-text.ts", 2],
    ["noStackInResponse-tested.js", 7],
    ["noStackInResponse-untagged.js", 0],
    ["r-server.js", 0],
  ],
  description:
    "No stack trace sent to the client: a caught error's `.stack`, or the error as JSON or a string, in a Suitelet or RESTlet response",
  details: [
    "Reported inside `response.write`/`writeLine` arguments or returned from a RESTlet entry point: `.stack`, and `JSON.stringify(e)` of a caught error, which carries the stack (verified).",
    "Reported in the same places: a caught error turned into a string (`String(e)`, `e.toString()`, a template or `+`). For a NetSuite error that gives the same JSON, stack included; for a plain JavaScript error it gives only the name and message (verified). The rule can't tell which one was caught, so send `e.message`.",
    "Only files that declare `@NScriptType Suitelet` or `Restlet` are checked, not untagged ones.",
    "Text that is only compared (`e.toString() === 'x'`), read (`String(e).includes('x')`), used as a key or passed to a `log` method is not reported. Text a string method returns, such as `String(e).trim()`, is.",
    "A RESTlet's function is checked when its own name is an entry point's (`get`, `post`, `put`, `delete`). One returned under another name, such as `doGet` in `return { get: doGet }`, is not followed.",
  ].join("\n\n"),
  preset: "recommended",
  sources: [owasp()],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
  verifications: [
    "error-serialisation",
    "suitelet-write-error",
    "error-string-forms",
  ],
} satisfies RuleData;
