// Every finding noWrongScriptTypeModules and noUnsupportedModuleInCustomTool split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { wrongScriptTypeModules } from "../../src/lib/wrong-script-type-modules.ts";
import { report } from "./report.ts";

// The query is noWrongScriptTypeModules' and noUnsupportedModuleInCustomTool's. Keep it in
// step with theirs.
export const noUnsupportedModuleInCustomTool = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node, context) {
    report(wrongScriptTypeModules(node, context.filePath));
  },
});
