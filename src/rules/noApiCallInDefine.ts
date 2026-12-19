import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  isUnavailableInDefine,
  moduleScopeCalls,
  refusedUsesInDefine,
} from "../lib/module-scope.ts";
import { declaredServerType } from "../lib/script-side.ts";

// The part of noModuleScopeApiCalls (and preferEntryPointInit) that makes a file
// unrunnable, for `minimal` (ADR 0016). Tier 1, Oracle's SAFE guide, pitfall 129: "All N/
// API modules are unavailable during the `define()` callback execution." Verified
// (2026.2, docs/verification/results/unrunnable-entry-scripts.md): when NetSuite creates
// a Suitelet's script record it runs the `define` callback, and refuses the record
// (SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE) for an uncaught `record.create`,
// `search.create`, `runtime.getCurrentUser()`, `runtime.envType`, `format.format` and
// `log.debug` (through N/log or the global), while `runtime.getCurrentScript()` and
// `search.createColumn()` work. A governed call throws on every run, since the callback
// has no governance (module-scope-record-calls.md, module-scope-search-call.md). Only
// those, and only outside `try`, conditions and loops: inside `try` the record is
// created. The other `log` methods are counted with `log.debug`. A failure verified for
// one server script type counts for all; client scripts and libraries stay with
// noModuleScopeApiCalls.
export const noApiCallInDefine = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!declaredServerType(node)) return;
    for (const call of moduleScopeCalls(node)) {
      if (!call.always || !isUnavailableInDefine(call)) continue;
      registerDiagnostic(
        call.node,
        "error",
        `${call.label} cannot run while the define callback runs, so NetSuite refuses the script record or the script fails as it loads; call it from an entry point.`,
      );
    }
    for (const use of refusedUsesInDefine(node)) {
      registerDiagnostic(
        use.node,
        "error",
        `${use.label} cannot run while the define callback runs, so NetSuite refuses the script record; move it into an entry point.`,
      );
    }
  },
});
