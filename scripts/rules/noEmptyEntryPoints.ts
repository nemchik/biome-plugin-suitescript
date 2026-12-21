import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["entry-points-unreturned.js", 1],
    // Outside the first define, where NetSuite never calls a function.
    ["classification-top-level-functions.js", 0],
    ["classification-later-define-functions.js", 0],
    // The first define's empty pageInit; main also reported the later define's execute (2).
    ["good.js", 1],
  ],
  description: "A returned entry point with an empty body",
  example: "tags-bad.js",
  preset: "recommended",
  sources: [help("script architecture", "subsect_0804042112")],
} satisfies RuleData;
