import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["noDeprecatedMember.js", 9],
    ["messages-split-calls.js", 2],
  ],
  description:
    "No module member or option the type definitions tag `@deprecated`",
  details:
    "It is an `error` for `https.requestSuitelet({ external })`, which throws. The rest are unverified.",
  preset: "recommended",
  sources: [typingsDirectory()],
  verifications: ["https-request-suitelet"],
} satisfies RuleData;
