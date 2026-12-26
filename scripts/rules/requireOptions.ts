import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 4],
    ["r-typings-es.ts", 1],
    ["r-define-variable.js", 1],
    ["define-this-parameter.ts", 1],
    ["matrix-mixed-import.ts", 1],
    ["matrix-split-calls.js", 1],
    // A local with the name of a module.
    ["matrix-shadowed-names.js", 0],
    ["matrix-this-parameter.ts", 1],
    ["matrix-reassigned-names.js", 0],
    ["matrix-reassigned-parameters.js", 7],
    ["requireOptions-url-format.js", 2],
    ["options-computed-keys.js", 6],
  ],
  description:
    "Every required option of a module function (`record.load`, `search.create`, `email.send`, ...) is present",
  details:
    "The type definitions say which options are required. That a call without one throws is verified in a RESTlet for `https.requestSuitelet` (`scriptId`, `deploymentId`), `crypto.createHmac` (`key`), and, with an empty options object, `action.execute` (the error names `recordType`), `documentCapture.documentToText` and `documentCapture.documentToStructure` (`file`), `machineTranslation.translate` (`targetLanguage`), `https.get` and `http.get` (`url`). It is also verified, with one option left out at a time, for `record.load`, `search.create`, `search.lookupFields` and the functions of `N/format`, `N/render` and `N/url`. The error is `SSS_MISSING_REQD_ARGUMENT`, but another one for `render.xmlToPdf` and the functions of `N/url`. `params` of `url.format` is not reported: the type definitions and Oracle's page require it, but the call works without it. For the other functions and options it is unverified, inferred from those pages.",
  preset: "recommended",
  sources: [typingsDirectory()],
  verifications: [
    "https-request-suitelet",
    "crypto-hmac-algorithms",
    "server-promises-other-modules",
    "https-plain-http-url",
    "require-options-missing",
  ],
} satisfies RuleData;
