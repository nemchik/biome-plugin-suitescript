import { help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["noFindLineGreaterThanZero.js", 6],
    // A tagged ES module with no N/ import is SuiteScript.
    ["matrix-tagged-es-module-scope.js", 1],
    ["matrix-split-after-dot.js", 1],
    ["own-object-suitelet.js", 0],
    ["own-object-named-factory.js", 0],
    ["own-object-destructured.js", 0],
    ["own-object-imported.js", 0],
    ["own-object-helpers.js", 1],
  ],
  description:
    "No `findSublistLineWithValue()` result compared with `> 0` (it returns 0 for the first line and -1 when not found)",
  details:
    "A call on one of the project's own modules or objects (`own.findSublistLineWithValue()`, `this`, a `new` one) is not checked. One on a helper function's parameter is.",
  preset: "recommended",
  sources: [
    upgrade("upgrade skill", "references/conversion-guide.md"),
    help("Record.findSublistLineWithValue", "section_4273157398"),
  ],
  verifications: ["record-sublist-line-index"],
} satisfies RuleData;
