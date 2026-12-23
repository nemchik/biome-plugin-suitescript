import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noStackInResponse-suitelet.js", 6],
    ["noStackInResponse.js", 4],
    ["noStackInResponse-untagged.js", 0],
    ["r-server.js", 0],
  ],
  description:
    "No stack trace sent to the client: a caught error's `.stack`, or the error as JSON or a string, in a Suitelet or RESTlet response",
  details: [
    "Reported inside `response.write`/`writeLine` arguments or returned from a RESTlet entry point: `.stack`, and `JSON.stringify(e)` of a caught error, which carries the stack (verified).",
    "Reported inside `response.write`/`writeLine` arguments only: a caught error turned into a string (`String(e)`, a template or `+`), which gives the same JSON for a NetSuite error (verified). A RESTlet that returns such a string sends the stack too, but the rule does not report it.",
    "Only files that declare `@NScriptType Suitelet` or `Restlet` are checked, not untagged ones.",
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
