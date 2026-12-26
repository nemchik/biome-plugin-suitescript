import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import {
  isGoverned,
  isModuleScopeChecked,
  isRefusedInDefine,
  moduleScopeCalls,
} from "../lib/module-scope.ts";

/** Calls that work while `define` runs and only describe something, by module. */
const FINE: Record<string, string> = {
  "N/error": "create",
  "N/search": "createColumn",
};

// Tier 1, Oracle's SAFE guide, pitfall 129 in its SKILL.md: "Use lazy
// initialization. Declare as `null` at module scope, initialize on first access
// from an entry point function." Its reason, that "any N/ API at module scope
// causes deployment failure", is disproved for one of the calls this rule reports:
// `runtime.getCurrentScript()` works while define() runs (C-011,
// docs/verification/results/module-scope-runtime-calls.md). The recommendation stands
// (docs/rule-priority.md, "Verified facts"), so this is a convention: `warn`, and in
// `recommended` because it is an Oracle pitfall whose reason holds for the other calls
// (C-011). Governed calls, which do fail, are noModuleScopeApiCalls' or
// noRefusedModuleScopeCalls'. `search.createColumn()` is not reported: it works there
// too (the same page, and docs/verification/results/unrunnable-entry-scripts.md) and only
// describes a column, so there is nothing to put off. Nor is `error.create()` from
// N/error, for the same reasons: it works at module scope in a library a Suitelet loads
// (unrunnable-entry-scripts.md, fifth round) and only builds an error (#317). Only a call on the module itself
// is reported (`search.create()`, not the `.run()` chained on it). A call NetSuite refuses at a
// server script's script record creation (`search.create`, `runtime.getCurrentUser()`,
// `format.format`, `cache.getCache()`) is noRefusedModuleScopeCalls' when it always runs in
// a script with `@NScriptType` or a library (#257). Where it may not run (a condition, a
// loop, after an early return, ...) it stays here as `warn`, as before #257 (C-011),
// although it fails if it runs while NetSuite creates the record. Nor does this rule report a
// `runtime.getCurrentScript()` whose `getParameter()` noRefusedModuleScopeCalls reports
// (module-scope-parameter-and-cache.md).
export const noModuleScopeInit = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const checkedByMinimal = isModuleScopeChecked(node);
    for (const call of moduleScopeCalls(node)) {
      if (!call.direct || isGoverned(call)) continue;
      if (FINE[call.module] === call.method) continue;
      // One mistake, one report: that rule names a getCurrentScript()'s getParameter().
      if (checkedByMinimal && (isRefusedInDefine(call) || call.parameterRead))
        continue;
      registerDiagnostic(
        call.node,
        "warning",
        `${call.label} runs at module scope; initialize it lazily from an entry point.`,
      );
    }
  },
});
