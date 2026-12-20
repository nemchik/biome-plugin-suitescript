import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  isRefusedInDefine,
  moduleScopeCalls,
  refusedUsesInDefine,
} from "../lib/module-scope.ts";
import { declaredType, isModuleScopeChecked } from "../lib/script-side.ts";

// The part of noModuleScopeApiCalls (and preferEntryPointInit) that makes a file
// unrunnable, for `minimal` (ADR 0016). Tier 1, Oracle's SAFE guide, pitfall 129: "All N/
// API modules are unavailable during the `define()` callback execution." Tier 3, Oracle's
// "SuiteScript 2.1 API Governance" table says which calls are governed. Verified (2026.2,
// docs/verification/results/unrunnable-entry-scripts.md): when NetSuite creates a
// Suitelet's script record it runs the `define` callback, and refuses the record
// (SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE) for an uncaught `record.create`,
// `search.create`, `query.runSuiteQL`, `https.get`, `search.lookupFields`, `file.load`,
// `config.load`, `currency.exchangeRate`, `runtime.getCurrentUser()`, `runtime.envType`,
// `format.format`, and `log.debug`, `log.audit`, `log.error` and `log.emergency`
// (through N/log or the global), and a `record.Type` read in a 2.1 script (fifth round;
// it worked in a 2.x script, whatever the account's 2.x preference: eighth round; Tier 0,
// ADR 0004 names this rule among the `minimal` rules that read the tag only to stay within
// what was verified) or in any library, while `runtime.getCurrentScript()`,
// `search.createColumn()`, `error.create()` and the other enums tested work. Every
// governed call is reported, not only the seven tried (one from each of seven modules):
// each was refused with the same SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE, whichever module,
// so the refusal comes from one mechanism, NetSuite's guard on API use while `define`
// runs, not from the member, and what worked is not governed (ADR 0016, amendment
// "one mechanism covers every case it reaches"; maintainer decision, 2026-12-18). Only outside `try`, conditions, loops and
// defaults in destructuring, and before any `return` or `throw`: inside `try` the record
// is created. Code in a function, a constructor, a getter, a setter or a class field
// without `static` runs later, so it is left out. Only the first `define`, which
// NetSuite runs, of a script with `@NScriptType` (a failure verified for one server
// script type counts for all, and a client script was refused the same way: sixth
// round) or of a library: the same calls in a library refuse the
// record of a 2.1 script that lists it as a dependency, directly or through another
// library (first, fourth and sixth rounds). Loaded lazily with `require` inside an entry
// point, a library runs them fine (module-scope-calls-lazy-library.md), but that is
// rare, and 2.0 or 2.x loaders are out of scope (ADR 0004), so libraries are reported (ADR 0016, "Libraries, as they are normally loaded").
export const noApiCallInDefine = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!isModuleScopeChecked(node)) return;
    const message = (label: string) =>
      declaredType(node)
        ? `${label} cannot be used while the define callback runs, so NetSuite refuses the script record; call it from an entry point.`
        : `${label} cannot be used while the define callback runs, so NetSuite refuses the record of a script that lists this library as a dependency; call it from a function.`;
    for (const call of moduleScopeCalls(node)) {
      if (isRefusedInDefine(call)) {
        registerDiagnostic(call.node, "error", message(call.label));
      }
    }
    for (const use of refusedUsesInDefine(node)) {
      registerDiagnostic(use.node, "error", message(use.label));
    }
  },
});
