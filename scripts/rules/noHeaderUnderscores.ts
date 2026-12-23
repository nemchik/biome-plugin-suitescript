import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["pages-bad.js", 1],
    ["matrix-split-calls.js", 1],
    ["https-quoted-keys.js", 2],
    ["https-unknown-header-names.js", 1],
  ],
  description: "No underscore in a custom `https.*` header name",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [help("N/https", "section_4418229131")],
} satisfies RuleData;
