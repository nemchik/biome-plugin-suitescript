import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { moduleScopeApiFindings } from "../lib/module-scope.ts";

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
// module scope are noModuleScopeInit's (the SAFE guide's lazy-initialisation
// advice), except those noRefusedModuleScopeCalls reports.
// Split for `minimal` (#257): a governed call that always runs in the first `define` of a
// script with `@NScriptType` or of a library is noRefusedModuleScopeCalls'. This rule
// keeps calls that may not run or whose error is caught, such as those inside `try`, a
// condition, an `async` callback or after an early `return` (they still fail when they run;
// unverified for an `async` or generator callback), a second `define` (not tested), and files whose type is only implied. The split
// is decided once, in src/lib/module-scope.ts. An ES module source NetSuite reads
// (`esScript`, src/lib/classify.ts) is read the same way, its top-level statements as
// the `define` factory its build makes (#271).
export const noModuleScopeApiCalls = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_MODULE"),
  run(node) {
    for (const call of moduleScopeApiFindings(node)) {
      if (call.unrunnable) continue;
      registerDiagnostic(
        call.node,
        "error",
        `${call.label} costs governance units, which a script does not have at module scope; call it from an entry point.`,
      );
    }
  },
});
