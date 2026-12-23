import { amd, btonasse, help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noModuleExtensions-factory.js", 3],
    ["noModuleExtensions-require.js", 5],
    ["noModuleExtensions-own.js", 0],
    ["noModuleExtensions-node.js", 0],
    ["noModuleExtensions-umd.js", 1],
    ["noModuleExtensions-factory-require.js", 1],
    ["noModuleExtensions-tagged.js", 1],
    ["noModuleExtensions-es.ts", 1],
    ["define-this-factory-require.ts", 1],
  ],
  description:
    "No `.js` in the module names of `define` and `require` (fixable)",
  details:
    'Change every name of a module together, in the whole project. `define` and `require([...])` load the same file of yours with or without `.js`, but `require("./helper.js")` with a single name loads nothing: it finds the module only if it was loaded as `./helper.js`, and throws "has not been loaded yet" if it was loaded as `./helper` (verified). So the fix is an unsafe one, which Biome applies only with `--write --unsafe`: run it on the whole project, not on one file.\n\nNever name a built-in module with `.js`. In a RESTlet, for ten modules in the `require` or `define` list of a module, only one of `N/x` and `N/x.js` had loaded when `require` returned, sometimes the `.js` one, and the other had given no callback and no error by then (verified).\n\nA `require("./helper.js")` with a single name is checked only in SuiteScript code. Elsewhere it is Node\'s own `require`, which may need the extension.',
  example: "bad.js",
  preset: "recommended",
  sources: [
    help("Custom Module Dependency Paths", "section_4430268304"),
    btonasse("no-module-extensions"),
    amd("no-module-extensions"),
  ],
  verifications: [
    "amd-module-loading",
    "require-single-name",
    "require-n-module-js-extension",
  ],
} satisfies RuleData;
