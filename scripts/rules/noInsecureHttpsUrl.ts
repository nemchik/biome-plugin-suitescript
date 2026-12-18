import { help, type RuleData } from "../sources.ts";

export default {
  description:
    "No `http://` URL passed to `https.*` (N/https refuses plain HTTP)",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [help("N/https", "section_4418229131")],
} satisfies RuleData;
