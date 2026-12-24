import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["mr-search.js", 1],
    ["noGetRangeAsInputData-split.js", 1],
    // An entry point returned, exported or set on `exports` under another name.
    ["entry-point-other-name-exports.js", 1],
    ["matrix-renamed-map-reduce.js", 1],
    ["noGetRangeAsInputData-shadowed.js", 0],
    ["noGetRangeAsInputData-variable.js", 1],
    ["noGetRangeAsInputData-nested.js", 0],
    // Missed: an arrow function that returns without `return`.
    ["noGetRangeAsInputData-forms.js", 5],
    ["class-members-map-reduce.js", 1],
  ],
  description:
    "`getInputData` returns the search object, not `getRange()` results",
  details:
    "Oracle says a search run in `getInputData` is more likely to time out than one NetSuite runs from the search object. That is unverified.",
  example: "mr-search.js",
  preset: "recommended",
  sources: [help("map/reduce best practices", "section_0801064715")],
} satisfies RuleData;
