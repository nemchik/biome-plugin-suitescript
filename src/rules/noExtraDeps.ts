import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { parseDefine } from "../lib/define.ts";
import { defineRule } from "../lib/file.ts";
import { stringValue } from "../lib/options.ts";

// More dependencies than callback parameters: the extra modules load but cannot
// be used. NetSuite does not fail on it, so this is a warning. Only `N/` modules: a
// project file may be loaded for its side effects. The matching
// check for parameters without a dependency is noExtraParams.
// ADR 0013: `warn`, in `recommended`. Reviewed as a possible style rule and kept: an
// unused dependency is dead code that still loads, not a naming or logging style.
export const noExtraDeps = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const def = parseDefine(node);
    // A rest parameter receives every module after the named ones.
    if (!def || def.rest) return;
    for (const extra of def.elements.slice(def.params.length)) {
      if (!stringValue(extra)?.startsWith("N/")) continue;
      registerDiagnostic(extra, "warning", `Excess module name ${extra.text}.`);
    }
  },
});
