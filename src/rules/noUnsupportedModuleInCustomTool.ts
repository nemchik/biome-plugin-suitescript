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
// The test was an array written in the file's one define(), with an inline callback. An ES
// module source is reported for the imports its build puts in that array: every value import in
// JavaScript but one with empty braces, and in TypeScript only a side-effect import, since a
// compiler drops an import whose bindings are used only as types. That a compiled tool is
// refused is inferred from custom-tool-modules.md: the build writes the same define() call
// (ADR 0016, amendment "one mechanism covers every case it reaches"; #271).
// Not tested, so left to noWrongScriptTypeModules: a list held in a variable and a second
// define(). Not tested, so neither rule reports it: a module loaded with require(), a named
// factory (`define([...], factory)`) and a library that a tool loads.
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
