import { help, type RuleData } from "../sources.ts";

export default {
  description:
    "`getInputData` returns the search object, not `getRange()` results",
  example: "mr-search.js",
  preset: "recommended",
  sources: [help("map/reduce best practices", "section_0801064715")],
} satisfies RuleData;
