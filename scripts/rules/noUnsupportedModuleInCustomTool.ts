import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noUnsupportedModuleInCustomTool.js", 2],
    ["noUnsupportedModuleInCustomTool-supported.js", 0],
    ["noUnsupportedModuleInCustomTool-list-variable.js", 0],
    ["noUnsupportedModuleInCustomTool-named-define.js", 0],
    ["noUnsupportedModuleInCustomTool-nested-define.js", 0],
    ["noUnsupportedModuleInCustomTool-2-0.js", 0],
    ["noUnsupportedModuleInCustomTool-second-define.js", 1],
    ["noUnsupportedModuleInCustomTool-client-module.js", 1],
    ["noUnsupportedModuleInCustomTool-require.js", 0],
    ["noUnsupportedModuleInCustomTool-named-factory.js", 1],
    ["noUnsupportedModuleInCustomTool-object-factory.js", 1],
    ["noUnsupportedModuleInCustomTool-library.js", 0],
    ["noUnsupportedModuleInCustomTool-suitelet.js", 0],
    ["noUnsupportedModuleInCustomTool-esm-define.js", 0],
    ["noUnsupportedModuleInCustomTool-esm-define.ts", 0],
    ["noUnsupportedModuleInCustomTool-esm.js", 2],
    ["noUnsupportedModuleInCustomTool-esm.ts", 1],
    ["tags-tool.js", 2],
  ],
  description:
    "No `N/llm` or `N/sftp` in the `define()` of a script with `@NScriptType CustomTool` (it deploys, but calling the tool fails, verified)",
  details: [
    'The call fails with "Couldn\'t load modules in the custom tool script because it uses unsupported modules." ([custom-tool-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/custom-tool-modules.md)). `N/http` and `N/https` load in a tool and are not reported, although the SAFE guide says they are not supported ([C-053](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-053)).',
    "The tools tested had an inline factory. One given by name, built by a call, in parentheses or an object counts too. That such a tool fails is inferred (ADR 0016's one-mechanism amendment): NetSuite refused a Suitelet that listed a missing module in each of those forms, so it loads the list whatever the factory is ([define-list-any-factory](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/define-list-any-factory.md)).",
    'In an ES module source with no `define`, an import its build keeps as a dependency counts: in JavaScript, every import except one with empty braces (`import {} from`); in TypeScript, only a side-effect import (`import "N/sftp"`) outside a `declare module` block. That NetSuite refuses a compiled tool is inferred from the same page (ADR 0016\'s one-mechanism amendment): none was deployed.',
    "`noWrongScriptTypeModules` reports the two modules in shapes that were not tested: a file tagged other than `@NApiVersion 2.1`, a list held in a variable, a `define()` that has a module id, is not the first or is not a top-level statement, a file with both a `define()` and an `import` or `export` (its build nests that `define()` in its own), and any other import but an `import type`. Neither rule reports a module that a tool loads with `require()` or re-exports (`export * from`), one in a list held in a variable beside a factory that is not inline, nor a library that a tool loads; what those do is unverified.",
  ].join("\n\n"),
  preset: "minimal",
  sources: [
    help("SuiteScript 2.1 custom tool script type", "article_1185045525"),
    help("Custom tool script error messages", "subsect_0804032431"),
    {
      ...safe("SAFE guide, pitfall 83"),
      note: "it also lists `N/http` and `N/https`, which load in a custom tool, and does not name `N/llm`",
    },
  ],
  splitFrom: "noWrongScriptTypeModules",
  tierZero: ["0016-minimal-reports-only-verified-unrunnable-files"],
  verifications: [
    "custom-tool-modules",
    "compiled-entry-point-shapes",
    "define-list-any-factory",
  ],
} satisfies RuleData;
