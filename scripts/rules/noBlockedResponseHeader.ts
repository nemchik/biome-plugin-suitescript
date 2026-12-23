import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 2],
    ["matrix-split-calls-response.js", 1],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "No header NetSuite blocks on a Suitelet response (`Location`, `Server`, `Date`, ...)",
  preset: "recommended",
  sources: [help("N/https", "section_4418229131")],
  verifications: ["suitelet-hsts-header", "suitelet-blocked-header-control"],
} satisfies RuleData;
