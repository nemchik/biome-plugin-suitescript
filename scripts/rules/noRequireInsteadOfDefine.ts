import { help, type RuleData } from "../sources.ts";

export default {
  cases: [["require-only.js", 1]],
  description: "A script uses `define()`, not a top-level `require([...], cb)`",
  preset: "recommended",
  sources: [help("invalid script example", "section_4527901694")],
} satisfies RuleData;
