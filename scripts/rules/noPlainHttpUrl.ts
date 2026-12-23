import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["pages-bad.js", 1],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls.js", 0],
  ],
  description:
    "No `http://` URL passed to `https.*` (N/https refuses plain HTTP)",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [help("N/https", "section_4418229131")],
} satisfies RuleData;
