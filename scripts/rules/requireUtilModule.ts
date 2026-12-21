import { type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["r-util.js", 1],
    ["r-util-module.js", 0],
    ["r-util-library.js", 0],
    // A tagged ES module with no N/ import is SuiteScript.
    ["matrix-tagged-es-module-scope.js", 1],
    // Top-level code next to the define NetSuite uses is in no SuiteScript module.
    ["matrix-es-define-top-level.js", 0],
  ],
  description:
    "A used `util.*` needs `N/util` loaded (the upgrade skill recommends it for `log`; the global needs no loading)",
  preset: "all",
  sources: [
    upgrade(
      "upgrade skill (conversion guide)",
      "references/conversion-guide.md",
    ),
  ],
} satisfies RuleData;
