import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { isServerScriptDefine } from "../lib/script-side.ts";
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
// reaches"). A failure verified for one server script type counts for all. Client
// scripts stay with noSuiteScript21OnlyModule: four of the modules are server-only
// (noWrongScriptTypeModules reports them in a client script),
// `N/crypto/random` supports 2.0 in a client script, and whether a 2.x client script is
// refused for `N/dataStore` was not tested. Libraries, a second `define` and imports
// stay there too.
// Tier 0, ADR 0004 names it among the rules that flag what a 2.0 or 2.x tag breaks.
export const noSuiteScript21OnlyDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!isServerScriptDefine(node)) return;
    for (const { nameNode, message } of suiteScript21OnlyDependencies(node)) {
      registerDiagnostic(
        nameNode,
        "error",
        `${message}, so NetSuite refuses the script record; change the tag to 2.1.`,
      );
    }
  },
});
