import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { requiresInsteadOfDefine } from "../lib/require-instead-of-define.ts";
import { declaredServerType } from "../lib/script-side.ts";

// The part of noRequireInsteadOfDefine that makes a file unrunnable, for `minimal`
// (ADR 0016). Tier 3, Oracle (entry point script validation): a script that uses a
// require statement instead of a define statement returns "SuiteScript 2.0 entry point
// scripts must implement one script type function." Verified (2026.2,
// docs/verification/results/unrunnable-entry-scripts.md): NetSuite refuses the script
// record of a 2.1 Suitelet, and of a 2.x one (seventh round), whose only top-level call
// is `require`. A failure verified
// for one server script type counts for all; client scripts and libraries stay with
// noRequireInsteadOfDefine.
export const requireDefineInScript = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(node) {
    if (!declaredServerType(node)) return;
    for (const call of requiresInsteadOfDefine(node)) {
      registerDiagnostic(
        call,
        "error",
        "Use define() instead of require(): NetSuite refuses the script record of a script without a define call.",
      );
    }
  },
});
