import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noInvalidJsonLiteral.js", 4],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls-response.js", 0],
  ],
  description:
    "A literal passed to `JSON.parse` is valid JSON (SuiteScript 2.1 throws on a trailing comma that 2.0 accepted)",
  preset: "recommended",
  sources: [help("Invalid JSON Parsing", "subsect_158755281853")],
  verifications: ["json-parse-invalid"],
} satisfies RuleData;
