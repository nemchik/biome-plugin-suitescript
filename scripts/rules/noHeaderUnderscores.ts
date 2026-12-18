import { help, type RuleData } from "../sources.ts";

export default {
  description: "No underscore in a custom `https.*` header name",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [help("N/https", "section_4418229131")],
} satisfies RuleData;
