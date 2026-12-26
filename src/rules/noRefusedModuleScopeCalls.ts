import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { moduleScopeApiFindings } from "../lib/module-scope.ts";

// The part of noModuleScopeApiCalls (and noModuleScopeInit) that makes a file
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
// `search.createColumn()`, `error.create()` and the other enums tested work.
// `cache.getCache()` and `runtime.getCurrentScript().getParameter()` were refused in a new
// 2.1 Suitelet too (module-scope-parameter-and-cache.md). A new 2.0 or 2.x one was refused
// for the first and not for the second (module-scope-parameter-and-cache-2-0.md), so the
// second is reported where a `record.Type` read is: in a 2.1 script or any library. That
// other script types and libraries refuse them is inferred from the same mechanism. Both
// worked in a 2.1 file uploaded over that of an existing script record, and are reported
// anyway, since a deploy that creates the record fails (ADR 0016, amendment 2026-12-26): so
// the message says when NetSuite refuses. Every
// governed call is reported, not only the seven tried (one from each of seven modules):
// each was refused with the same SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE, whichever
// module, so the refusal comes from one mechanism, NetSuite's guard on API use while
// `define` runs, not from the member, and what worked is not governed (ADR 0016,
// amendment "one mechanism covers every case it reaches", 2026-12-20). Only a call
// that always runs (walkLoading in src/lib/module-scope.ts): not in `try`, where the record is
// created, a condition, a loop, a `with` or a default in destructuring, nor after a `?.` in
// its chain, on the right of `??=`, `||=` or `&&=`, or after a `return`, `throw` or labelled
// `break`. Nor in an `async` or generator callback, whose error does not leave the call: what
// NetSuite does with one is unverified. Code in a function, a constructor, a
// getter, a setter or a class field without `static` runs later, so it is left out.
// Only the first `define`, which NetSuite runs, of a script with `@NScriptType` (a
// failure verified for one server script type counts for all, and a client script was
// refused the same way: sixth round) or of a library: the same calls in a library
// refuse the record of a 2.1 script that lists it as a dependency, directly or through
// another library (first, fourth and sixth rounds). Loaded lazily with `require` inside
// an entry point, a library runs them fine (module-scope-calls-lazy-library.md), but
// that is rare, and 2.0 or 2.x loaders are out of scope (ADR 0004), so libraries are
// reported (ADR 0016, "Libraries, as they are normally loaded").
// An ES module source with no `define` (TypeScript, or JavaScript with `import` and
// `export`) that is SuiteScript (`isSuiteScript`, src/lib/classify.ts) is
// read the same way: its build wraps every top-level statement in the `define` factory (the swc
// 1.16.31 and tsc 5.9.3 AMD output in
// docs/verification/results/compiled-entry-point-shapes.md), so its module scope is that factory, its imports the factory's
// parameters, and a call through a named import (`create()` from N/record, compiled to
// `(0, _record.create)()`) a call on its module. Lint the source, never the build
// output (ADR 0017).
export const noRefusedModuleScopeCalls = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_MODULE"),
  run(node) {
    const found = moduleScopeApiFindings(node).filter((f) => f.unrunnable);
    if (found.length === 0) return;
    const script = !!classify(node).declaredType;
    const where =
      node.kind === "JS_MODULE"
        ? "at module scope, which the build puts in the define callback"
        : "while the define callback runs";
    for (const { node: use, label } of found) {
      registerDiagnostic(
        use,
        "error",
        script
          ? `${label} cannot be used ${where}, so NetSuite refuses to create the script record; call it from an entry point.`
          : `${label} cannot be used ${where}, so NetSuite refuses to create the record of a script that lists this library as a dependency; call it from a function.`,
      );
    }
  },
});
