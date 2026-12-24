import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { suiteScript21OnlyDependencies } from "../lib/suitescript-21-only.ts";

// Tier 3 (Oracle help, "SuiteScript 2.1 Modules", chapter_4220488571, "Supported Script
// Types" column): N/dataStore, N/documentCapture, N/llm, N/machineTranslation and N/pgp
// are "SuiteScript 2.1 only", and N/crypto/random is for "Client and server scripts;
// server scripts support SuiteScript 2.1 only". The table's footnote: "If you include a
// module in a script that is not a supported script type, an execution error will occur."
// The code fails, so the rule is `error` (ADR 0013). It reports only files tagged
// `@NApiVersion 2.0` or `2.x` (`2.X` counts): in a 2.1 file the module is fine. Tier 0,
// ADR 0004 assumes 2.1 only; like noOldApiVersion, this rule exists to flag what a 2.0
// tag breaks. N/crypto/random is left alone in a client script (tagged
// `@NScriptType ClientScript`, or inferred from its entry points).
// Verified by hand for all six in a 2.0 Suitelet (N/crypto/random as a server script)
// (docs/verification/results/suitescript-2-1-only-modules.md): NetSuite refuses to create
// the script record (MODULE_DOES_NOT_EXIST), while a 2.1 control loads each module.
// Split for `minimal` (#257): a `define` dependency of a server script with
// `@NScriptType` is noSuiteScript21OnlyDependency's, since NetSuite refuses its record.
// So is an import or re-export its build lists as a dependency in an ES module source of
// such a script (#271, #290). This rule keeps the other imports and re-exports,
// libraries, client scripts and scripts with an implied type.
export const noSuiteScript21OnlyModule = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT", "JS_EXPORT"),
  run(node, context) {
    for (const found of suiteScript21OnlyDependencies(node, context.filePath)) {
      if (found.unrunnable) continue;
      registerDiagnostic(
        found.node,
        "error",
        `${found.message}; change the tag to 2.1.`,
      );
    }
  },
});
