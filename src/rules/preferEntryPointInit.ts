import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { isGoverned, moduleScopeCalls } from "../lib/module-scope.ts";

// Tier 1, Oracle's SAFE guide, pitfall 129 in its SKILL.md: "Use lazy
// initialization. Declare as `null` at module scope, initialize on first access
// from an entry point function." Its reason, that "any N/ API at module scope
// causes deployment failure", is disproved for the calls this rule reports:
// `runtime.getCurrentScript()` and `search.createColumn()` work while define()
// runs (C-011, docs/verification/results/module-scope-runtime-calls.md). The
// recommendation stands (docs/rule-priority.md, "Verified facts"), so this is a
// convention: `warn`, and in `all` because the guide recommends it rather than
// requiring it. Governed calls, which do fail, are noModuleScopeApiCalls'. Only a
// call on the module itself is reported (`search.create()`, not the `.run()`
// chained on it).
export const preferEntryPointInit = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    for (const call of moduleScopeCalls(node)) {
      if (!call.direct || isGoverned(call)) continue;
      registerDiagnostic(
        call.node,
        "warning",
        `${call.label} runs at module scope; initialize it lazily from an entry point.`,
      );
    }
  },
});
