import { acdvs, btonasse, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["noInvalidModules-types.js", 1],
    ["types-module.js", 1],
    ["bad.js", 1],
    ["es.ts", 0],
    ["noInvalidModules-types.ts", 0],
    ["good.js", 0],
  ],
  description:
    "A `define` dependency is not `N/types` or an `N/` module that does not exist (NetSuite refuses the script record, and a library throws MODULE_DOES_NOT_EXIST as it loads, verified)",
  preset: "minimal",
  sources: [
    typings("types"),
    acdvs("no-invalid-modules"),
    btonasse("no-invalid-modules"),
  ],
  verifications: [
    "library-load-tags-and-modules",
    "unrunnable-entry-scripts",
    "n-types-load",
  ],
} satisfies RuleData;
