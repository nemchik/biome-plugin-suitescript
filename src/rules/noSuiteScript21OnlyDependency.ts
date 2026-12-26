import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { suiteScript21OnlyDependencies } from "../lib/suitescript-21-only.ts";

// The part of noSuiteScript21OnlyModule that makes a file unrunnable, for `minimal`
// (ADR 0016). Tier 3: Oracle's "SuiteScript 2.1 Modules" marks these modules
// "SuiteScript 2.1 only". Verified (2026.2): NetSuite refuses the script record of a
// 2.0 Suitelet with any of the six as a `define` dependency, and of a 2.x Suitelet and
// a 2.x RESTlet with `N/llm`, also with "Execute SuiteScript 2.x Server Scripts as" set
// to 2.1 (docs/verification/results/suitescript-2-1-only-modules.md,
// unrunnable-entry-scripts.md, eighth round). Only `N/llm` was tried under 2.x; the
// other five are reported there too: each 2.0 refusal and the 2.x `N/llm` one is the
// same SuiteScriptModuleLoaderError, MODULE_DOES_NOT_EXIST ("Module does not exist:
// /SS_SCRIPT_FOR_METADATA.js"), made of Rhino objects: NetSuite evaluates a 2.0 and a
// 2.x file with the same loader on Rhino when it creates the record, whatever engine
// later runs it, so a module that loader lacks under 2.0 is refused by the same
// mechanism under 2.x (ADR 0016, amendment "one mechanism covers every case it
// reaches"). A failure verified for one server script type counts for all. The factory does not
// matter: a 2.0 Suitelet with `N/llm` and its factory given by name was refused with the same
// error, and a 2.1 one with a missing module was refused with every form of factory tried
// (docs/verification/results/define-list-any-factory.md); the other forms under 2.0 and 2.x,
// and a UMD wrapper's parameter, are inferred from it (ADR 0016, the same amendment). Client
// scripts stay with noSuiteScript21OnlyModule: four of the modules are server-only
// (noWrongScriptTypeModules reports them in a client script),
// `N/crypto/random` supports 2.0 in a client script, and whether a 2.x client script is
// refused for `N/dataStore` was not tested. Libraries and a second `define` stay there
// too. An ES module source with no `define` and a declared server `@NScriptType` is
// read by the dependencies its build lists: every value import and re-export in
// JavaScript but one with empty braces, which tsc 5.9.3 drops, a side-effect import or
// an `export *` in TypeScript (a compiler drops an import whose bindings are used only
// as types); other TypeScript imports and re-exports stay with
// noSuiteScript21OnlyModule (#271, #290). No compiled re-export was deployed: that one
// is refused is inferred from the two pages above (ADR 0016, the same amendment), since
// swc 1.16.31 and tsc 5.9.3 list its module in the `define`'s array.
// Tier 0, ADR 0004 names it among the rules that flag what a 2.0 or 2.x tag breaks.
export const noSuiteScript21OnlyDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT", "JS_EXPORT"),
  run(node, context) {
    for (const found of suiteScript21OnlyDependencies(node, context.filePath)) {
      if (!found.unrunnable) continue;
      registerDiagnostic(
        found.node,
        "error",
        `${found.message}, so NetSuite refuses the script record; change the tag to 2.1.`,
      );
    }
  },
});
