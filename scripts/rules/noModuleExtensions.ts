import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [["noModuleExtensions-factory.js", 2]],
  description: "No `.js` in `define` dependency names (fixable)",
  example: "bad.js",
  preset: "all",
  sources: [btonasse("no-module-extensions"), amd("no-module-extensions")],
} satisfies RuleData;
