import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { amdName } from "../lib/amd-name.ts";
import { isScriptDefine } from "../lib/script-side.ts";

// The part of noAmdName that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 4: btonasse `no-amd-name`, eslint-plugin-amd `no-name`. Verified (2026.2,
// docs/verification/results/amd-module-loading.md): NetSuite refuses the script record
// of a Suitelet with a named define ("SuiteScript 2.1 entry point scripts must implement
// one script type function."), tagged 2.1 or 2.x, and with a name equal to the file's
// own path (unrunnable-entry-scripts.md, seventh round). The refusal is NetSuite finding
// no script type function at record creation, verified for a client script too
// (client-recalc-entry-point.md), so client scripts are reported as well (ADR 0016).
// Libraries and a second `define` stay with noAmdName.
export const noAmdNameInScript = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const id = amdName(node);
    if (!id || !isScriptDefine(node)) return;
    registerDiagnostic(
      id,
      "error",
      "No AMD module name in a script: NetSuite refuses its script record. Delete the name.",
    );
  },
});
