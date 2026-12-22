import { amd, btonasse, help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noModuleExtensions-factory.js", 3],
    ["noModuleExtensions-require.js", 5],
    ["noModuleExtensions-own.js", 0],
  ],
  description:
    "No `.js` in the module names of `define` and `require` (fixable)",
  example: "bad.js",
  preset: "recommended",
  sources: [
    help("Custom Module Dependency Paths", "section_4430268304"),
    btonasse("no-module-extensions"),
    amd("no-module-extensions"),
  ],
  verifications: ["amd-module-loading"],
} satisfies RuleData;
