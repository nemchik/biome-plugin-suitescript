import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  isGoverned,
  isRefusedInDefine,
  moduleScopeCalls,
} from "../lib/module-scope.ts";
import { isModuleScopeChecked } from "../lib/script-side.ts";

// Tier 1, Oracle's SAFE guide, pitfall 129 in its SKILL.md: "Use lazy
// initialization. Declare as `null` at module scope, initialize on first access
// from an entry point function." Its reason, that "any N/ API at module scope
// causes deployment failure", is disproved for some of the calls this rule reports:
// `runtime.getCurrentScript()` and `search.createColumn()` work while define()
// runs (C-011, docs/verification/results/module-scope-runtime-calls.md). The
// recommendation stands (docs/rule-priority.md, "Verified facts"), so this is a
// convention: `warn`, and in `all` because the guide recommends it rather than
// requiring it. Governed calls, which do fail, are noModuleScopeApiCalls' or
// noApiCallInDefine's. Only a call on the module itself is reported
// (`search.create()`, not the `.run()` chained on it). A call NetSuite refuses at a
// server script's script record creation (`search.create`, `runtime.getCurrentUser()`,
// `format.format`) is noApiCallInDefine's when it always runs in a script with
// `@NScriptType` or a library (#257). In a condition, a loop or after an early return
// it stays here as `warn`, as before #257 (C-011), although it fails if it runs while
// NetSuite creates the record.
export const preferEntryPointInit = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const checkedByMinimal = isModuleScopeChecked(node);
    for (const call of moduleScopeCalls(node)) {
      if (!call.direct || isGoverned(call)) continue;
      if (checkedByMinimal && isRefusedInDefine(call)) continue;
      registerDiagnostic(
        call.node,
        "warning",
        `${call.label} runs at module scope; initialize it lazily from an entry point.`,
      );
    }
  },
});
