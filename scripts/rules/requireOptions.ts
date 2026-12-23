import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 4],
    ["r-typings-es.ts", 1],
    ["r-define-variable.js", 1],
    ["define-this-parameter.ts", 1],
    ["matrix-mixed-import.ts", 1],
    ["matrix-split-calls.js", 1],
    ["matrix-this-parameter.ts", 1],
  ],
  description:
    "Every required option of a module function (`record.load`, `search.create`, `email.send`, ...) is present",
  details:
    "The type definitions say which options are required. That a call without one throws `SSS_MISSING_REQD_ARGUMENT` is verified in a RESTlet for `https.requestSuitelet` (`scriptId`, `deploymentId`), `crypto.createHmac` (`key`), and, with an empty options object, `action.execute` (the error names `recordType`), `documentCapture.documentToText` and `documentCapture.documentToStructure` (`file`) and `machineTranslation.translate` (`targetLanguage`). For the other functions and options it is unverified, inferred from those pages.",
  preset: "recommended",
  sources: [typingsDirectory()],
  verifications: [
    "https-request-suitelet",
    "crypto-hmac-algorithms",
    "server-promises-other-modules",
  ],
} satisfies RuleData;
