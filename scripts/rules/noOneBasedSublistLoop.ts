import { help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["noOneBasedSublistLoop.js", 3],
    ["matrix-split-after-dot.js", 1],
    ["own-object-suitelet.js", 0],
    ["own-object-named-factory.js", 0],
    ["own-object-destructured.js", 0],
    ["own-object-helpers.js", 1],
  ],
  description:
    "No sublist loop from 1 to `<=` the line count that passes the counter as `line` (lines are 0-based)",
  details:
    "A line count from one of the project's own modules or objects (`own.getLineCount()`, `this`, a `new` one) is not checked. One from a helper function's parameter is.",
  preset: "recommended",
  sources: [
    upgrade("upgrade skill", "references/breaking-changes.md"),
    help("Record.findSublistLineWithValue", "section_4273157398"),
  ],
  verifications: ["record-sublist-line-index"],
} satisfies RuleData;
