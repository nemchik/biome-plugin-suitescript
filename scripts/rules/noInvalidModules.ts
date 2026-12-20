import { acdvs, btonasse, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["minimal-second-define.js", 1],
    ["noInvalidModules-types.js", 3],
    ["types-module.js", 0],
    ["bad.js", 0],
    ["es.ts", 1],
    ["noInvalidModules-types.ts", 0],
  ],
  description:
    "Unknown `N/...` modules in an `import`, and a runtime load of `N/types` with `import` or `require`, which exists only in the type definitions (verified: it throws MODULE_DOES_NOT_EXIST). A dependency of a file's first `define` is `noUnknownModuleDependency`'s (this rule keeps a later `define`'s)",
  example: "es.ts",
  preset: "recommended",
  sources: [
    typings("types"),
    acdvs("no-invalid-modules"),
    btonasse("no-invalid-modules"),
  ],
  verifications: ["n-types-load"],
} satisfies RuleData;
