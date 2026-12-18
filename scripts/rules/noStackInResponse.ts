import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noStackInResponse-suitelet.js", 6],
    ["noStackInResponse.js", 4],
    ["noStackInResponse-untagged.js", 0],
    ["r-server.js", 0],
  ],
  description:
    "No `.stack`, or `JSON.stringify(e)` of a caught error (it carries the stack, verified), inside `response.write`/`writeLine` arguments or returned from a RESTlet entry point, and no caught error turned into a string (`String(e)`, a template or `+`: the same JSON, verified) inside `response.write`/`writeLine` arguments; only in files that declare `@NScriptType Suitelet` or `Restlet` (untagged files are not checked)",
  preset: "recommended",
  sources: [owasp()],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
  verifications: ["error-serialisation", "suitelet-write-error"],
} satisfies RuleData;
