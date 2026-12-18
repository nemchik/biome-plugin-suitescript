import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [["noDeprecatedMember.js", 9]],
  description:
    "No module member or option the type definitions tag `@deprecated` (`error` for `https.requestSuitelet({ external })`, which throws; the rest unverified)",
  preset: "recommended",
  sources: [typingsDirectory()],
  verifications: ["https-request-suitelet"],
} satisfies RuleData;
