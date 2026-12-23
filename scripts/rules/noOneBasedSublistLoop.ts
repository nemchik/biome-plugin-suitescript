import { help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["noOneBasedSublistLoop.js", 3],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "No sublist loop from 1 to `<=` the line count that passes the counter as `line` (lines are 0-based)",
  preset: "recommended",
  sources: [
    upgrade("upgrade skill", "references/breaking-changes.md"),
    help("Record.findSublistLineWithValue", "section_4273157398"),
  ],
  verifications: ["record-sublist-line-index"],
} satisfies RuleData;
