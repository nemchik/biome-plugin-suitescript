import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-define-variable.js", 0],
    ["define-shapes.js", 1],
    ["noExtraDeps-project-files.js", 3],
    ["define-rest-parameter.js", 1],
    ["define-this-parameter.ts", 1],
  ],
  description:
    "An `N/` module listed after the last callback parameter (it loads but is unused)",
  preset: "recommended",
  sources: [btonasse("no-extra-modules"), amd("no-extra-deps")],
} satisfies RuleData;
