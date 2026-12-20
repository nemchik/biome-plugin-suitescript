import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { amdName } from "../lib/amd-name.ts";
import { isScriptDefine } from "../lib/script-side.ts";

// Anonymous AMD modules only: NetSuite/bundlers assign the module ID.
// Tier 4: btonasse `no-amd-name`, eslint-plugin-amd `no-name`.
// ADR 0013: `error`, verified (docs/verification/results/amd-module-loading.md): a named
// define in an entry script cannot become a script record ("must implement one script
// type function"), and a library whose name differs from its path loads as `undefined`.
// Split for `minimal` (#257): the first `define` of a script with `@NScriptType` is
// noAmdNameInScript's.
// This rule keeps libraries, scripts with an implied type and a second `define`. It was a Grit rule with a safe fix; a
// Grit pattern cannot read the `@NScriptType` comment, so it is a JavaScript rule now,
// without the fix: delete the module id.
export const noAmdName = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const id = amdName(node);
    if (!id || isScriptDefine(node)) return;
    registerDiagnostic(
      id,
      "error",
      "No AMD module name should be provided; delete it, and NetSuite names the module by its path.",
    );
  },
});
