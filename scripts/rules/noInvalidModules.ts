import { acdvs, btonasse, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["esm-type-only-imports.ts", 0],
    ["esm-types-loads.js", 0],
    ["esm-types-loads.ts", 2],
    ["esm-unknown-module.js", 0],
    ["esm-unknown-module.ts", 1],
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
    "Unknown `N/...` modules in an `import`, and a runtime load of `N/types` or an `N/plugins/*` module with `import` or `require`, which exist only in the type definitions (verified: they throw MODULE_DOES_NOT_EXIST, in a Custom GL Lines plug-in too; feature dependence was ruled out: Custom GL Lines and Server SuiteScript were enabled). A dependency of a file's first `define` is `noUnknownModuleDependency`'s (this rule keeps a later `define`'s), and so is an import or re-export that the build of an ES module NetSuite reads keeps as a dependency. Re-exports (`export * from`, `export * as`, `export { X } from` without `type`) and a side-effect `import \"N/types\"` in TypeScript are read too; a plain TypeScript import of `N/types` is left to Biome's `useImportType`",
  example: "es.ts",
  preset: "recommended",
  sources: [
    typings("types"),
    acdvs("no-invalid-modules"),
    btonasse("no-invalid-modules"),
  ],
  verifications: ["n-types-load", "n-plugins-modules"],
} satisfies RuleData;
