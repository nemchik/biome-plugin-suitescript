import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 2],
    ["matrix-split-calls-response.js", 1],
    ["matrix-split-after-dot.js", 1],
    ["own-object-no-suitescript.js", 0],
    ["own-object-suitelet.js", 0],
    ["own-object-named-factory.js", 0],
    ["own-object-destructured.js", 0],
    ["own-object-library.js", 1],
    ["own-object-empty-tag.js", 1],
    ["own-object-helpers.js", 1],
  ],
  description:
    "No header NetSuite blocks on a Suitelet response (`Location`, `Server`, `Date`, ...)",
  details:
    "Checked in SuiteScript only, on anything named like a response, a helper function's parameter included, but not on one of the project's own modules (`own.response`) or objects.",
  preset: "recommended",
  sources: [help("N/https", "section_4418229131")],
  verifications: ["suitelet-hsts-header", "suitelet-blocked-header-control"],
} satisfies RuleData;
