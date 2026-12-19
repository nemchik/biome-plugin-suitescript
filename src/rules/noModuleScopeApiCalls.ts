import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  isGoverned,
  isRefusedInDefine,
  moduleScopeCalls,
} from "../lib/module-scope.ts";
import { isServerScriptDefine } from "../lib/script-side.ts";

// Tier 1, Oracle's SAFE guide, pitfall 129 in its SKILL.md: "All N/ API modules
// are unavailable during the `define()` callback execution. Calling
// `runtime.getCurrentScript()`, `record.load()`, or any N/ API at module scope
// causes deployment failure." A verification shows that blanket claim is wrong
// (C-011, C-019): in a deployed RESTlet (2026.2) `record.create` and `record.load`
// at module scope stop the module loading, a search's `getRange` throws a
// catchable SSS_USAGE_LIMIT_EXCEEDED, and `runtime.getCurrentScript()`,
// `runtime.envType` and `search.createColumn()` work
// (docs/verification/results/module-scope-record-calls.md,
// module-scope-search-call.md and module-scope-runtime-calls.md). Every call that
// failed costs governance units, and every call that worked costs none: the
// usage-limit error says the script has no units while define() runs. So this
// rule reports a call that Oracle's governance table (Tier 3, "SuiteScript 2.1
// API Governance") gives a cost, as `error` in `recommended` (ADR 0013). Seven
// governed calls from seven modules were later refused at a Suitelet's script record
// creation (unrunnable-entry-scripts.md). The other N/ calls at
// module scope are preferEntryPointInit's (the SAFE guide's lazy-initialisation
// advice).
// Split for `minimal` (#257): a governed call that always runs in the first `define` of a
// server script with `@NScriptType` is noApiCallInDefine's. This rule keeps calls inside
// `try`, a condition or after an early `return` there (they still fail when they run),
// a second `define` (not tested), libraries (a library loaded with `require` inside an
// entry point runs them fine: docs/verification/results/module-scope-calls-lazy-library.md,
// but one listed as a dependency fails with the script) and client scripts (not tested).
export const noModuleScopeApiCalls = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const checked = isServerScriptDefine(node);
    for (const call of moduleScopeCalls(node)) {
      if (!isGoverned(call) || isRefusedInDefine(call, checked)) continue;
      registerDiagnostic(
        call.node,
        "error",
        `${call.label} costs governance units, which a script does not have at module scope; call it from an entry point.`,
      );
    }
  },
});
