import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noErrorStringify.js", 3],
    ["noErrorStringify-client.js", 0],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls-response.js", 0],
  ],
  description:
    "No `JSON.stringify` of an `Error` created with a message (`new Error('x')`): SuiteScript 2.1 drops the non-enumerable `message`",
  preset: "recommended",
  sources: [help("Error Object Properties", "subsect_158755291553")],
  verifications: ["error-serialisation"],
} satisfies RuleData;
