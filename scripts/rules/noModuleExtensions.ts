import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  // One report per define: Biome repeats `--write` until every path is fixed.
  cases: [["noModuleExtensions-factory.js", 2]],
  description: "No `.js` in `define` dependency names (fixable)",
  example: "bad.js",
  preset: "all",
  sources: [btonasse("no-module-extensions"), amd("no-module-extensions")],
} satisfies RuleData;
