import { type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["r-util.js", 1],
    ["r-util-module.js", 0],
    ["r-util-library.js", 0],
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
