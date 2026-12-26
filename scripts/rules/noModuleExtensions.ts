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
    ["noModuleExtensions-built-in.js", 8],
    ["noModuleExtensions-built-in-variable.js", 1],
    ["noModuleExtensions-built-in-es.ts", 3],
  ],
  description:
    "No `.js` in the module names of `define` and `require`, nor of a built-in module in an `import` (fixable)",
  details:
    'Change every name of a module together, in the whole project. `define` and `require([...])` load the same file of yours with or without `.js`, but `require("./helper.js")` with a single name loads nothing: it finds the module only if it was loaded as `./helper.js`, and throws "has not been loaded yet" if it was loaded as `./helper` (verified). So the fix is an unsafe one, which Biome applies only with `--write --unsafe`: run it on the whole project, not on one file.\n\nNever name a built-in module with `.js`: that is an error, where a file of your own is a warning. In a RESTlet, for ten modules in the `require` or `define` list of a module, only one of `N/x` and `N/x.js` had loaded when `require` returned, sometimes the `.js` one, and the other had given no callback and no error by then (verified for `N/compress`, `N/crypto/random`, `N/currency`, `N/file`, `N/format`, `N/record`, `N/runtime`, `N/search`, `N/ui/serverWidget` and `N/xml`; for the other modules unverified, inferred from those). The one exception seen is `N/error` through the global `require`, which a module calls when it does not list `require`: it loaded by both names, as the same object (verified). An `import` or `export ... from` was not tested: it is reported because its build lists the name in a `define` (inferred).\n\nA `require("./helper.js")` with a single name is checked only in a SuiteScript file or inside a `define`. Elsewhere it is Node\'s own `require`, which may need the extension.',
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
