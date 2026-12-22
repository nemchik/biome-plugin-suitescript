import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noModuleExtensions-factory.js", 3],
    ["noModuleExtensions-require.js", 5],
    ["noModuleExtensions-own.js", 0],
  ],
  description:
    "No `.js` in the module names of `define` and `require` (fixable)",
  example: "bad.js",
  preset: "all",
  sources: [btonasse("no-module-extensions"), amd("no-module-extensions")],
} satisfies RuleData;
