import { acdvs, btonasse, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["minimal-second-define.js", 0],
    ["noInvalidModules-types.js", 1],
    ["types-module.js", 1],
    ["bad.js", 1],
    ["es.ts", 0],
    ["noInvalidModules-types.ts", 0],
    ["good.js", 0],
  ],
  description:
    "A file's first `define` has no `N/types` or `N/` module that does not exist as a dependency (NetSuite refuses the script record, client scripts included, and a library throws MODULE_DOES_NOT_EXIST as it loads, verified)",
  preset: "minimal",
  sources: [
    typings("types"),
    acdvs("no-invalid-modules"),
    btonasse("no-invalid-modules"),
  ],
  tierZero: ["0016-minimal-reports-only-verified-unrunnable-files"],
  verifications: [
    "library-load-tags-and-modules",
    "unrunnable-entry-scripts",
    "n-types-load",
  ],
} satisfies RuleData;
