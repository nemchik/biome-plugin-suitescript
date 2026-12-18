import { help, type RuleData } from "../sources.ts";

export default {
  cases: [["r-defines.js", 1]],
  description: "A script calls `define()` only once",
  preset: "recommended",
  sources: [
    help("entry point validation", "chapter_4527904430"),
    help("validation errors", "section_4503568059"),
  ],
} satisfies RuleData;
