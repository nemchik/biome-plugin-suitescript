import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { wrongScriptTypeModules } from "../lib/wrong-script-type-modules.ts";

// The part of noWrongScriptTypeModules that makes a file unrunnable, for `minimal`
// (ADR 0016). Tier 3, Oracle help, SuiteScript 2.1 Custom Tool Script Type
// (article_1185045525): "The N/llm and N/sftp modules are not supported in custom tool
// scripts." Verified (2026.2, docs/verification/results/custom-tool-modules.md, C-053): a
// 2.1 tool whose define() lists either one deploys, and calling it fails before its function
// returns anything, with "Couldn't load modules in the custom tool script because it uses
// unsupported modules." So `error`, and in `minimal`: the failure is in loading the modules,
// whatever the tool is given. N/http and N/https load, so they are not reported, although the
// SAFE guide (Tier 1, pitfall 83) lists them with N/sftp.
// The test was a 2.1 file with one top-level define([...], callback), the callback inline. Any
// other factory (given by name, built by a call, in parentheses, an object) is reported too. That
// such a tool fails is inferred, since the two were not tested together: NetSuite refused a
// Suitelet that listed a missing module in each of those forms, so it loads the list whatever
// the factory is (docs/verification/results/define-list-any-factory.md; ADR 0016, amendment "one
// mechanism covers every case it reaches"; #421). An
// ES module source is reported for the imports its build puts in that array: every value import in
// JavaScript but one with empty braces, and in TypeScript only a side-effect import, since a
// compiler drops an import whose bindings are used only as types. That a compiled tool is
// refused is inferred from custom-tool-modules.md, since the build lists the module in the same
// array, and NetSuite reads a compiled Suitelet as its define() (compiled-entry-point-shapes.md;
// ADR 0016, amendment "one mechanism covers every case it reaches"; #271).
// Not tested, so left to noWrongScriptTypeModules: a file tagged other than 2.1, a list held in a
// variable, a define() that has a module id, is not the first or is not a top-level statement, and
// a file with both a define() and an import or export, whose build nests that define() in its own.
// Not tested, so neither rule reports it: a module loaded with require() or re-exported
// (`export * from "N/llm"`), one in a variable's list beside a factory that is not inline, and a
// library that a tool loads.
export const noUnsupportedModuleInCustomTool = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node, context) {
    for (const found of wrongScriptTypeModules(node, context.filePath)) {
      if (!found.unrunnable) continue;
      registerDiagnostic(
        found.node,
        "error",
        `${found.message} The tool deploys, but calling it fails. Remove the module.`,
      );
    }
  },
});
