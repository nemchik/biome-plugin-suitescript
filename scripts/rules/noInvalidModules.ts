import { acdvs, btonasse, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["minimal-second-define.js", 1],
    ["noInvalidModules-types.js", 3],
    ["types-module.js", 0],
    ["bad.js", 0],
    ["es.ts", 1],
    ["noInvalidModules-types.ts", 0],
    ["plugins-module-suitelet.js", 0],
    ["plugins-module-customgl.js", 0],
    ["plugins-module-require.js", 1],
  ],
  description:
    "Unknown `N/...` modules in an `import`, and a runtime load of `N/types` or an `N/plugins/*` module with `import` or `require`, which exist only in the type definitions (verified: they throw MODULE_DOES_NOT_EXIST, in a Custom GL Lines plug-in too; feature dependence was ruled out: Custom GL Lines and Server SuiteScript were enabled). A dependency of a file's first `define` is `noUnknownModuleDependency`'s (this rule keeps a later `define`'s)",
  example: "es.ts",
  preset: "recommended",
  sources: [
    typings("types"),
    acdvs("no-invalid-modules"),
    btonasse("no-invalid-modules"),
  ],
  verifications: ["n-types-load", "n-plugins-modules"],
} satisfies RuleData;
