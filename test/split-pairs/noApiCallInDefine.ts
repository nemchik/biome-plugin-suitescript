// Every finding noModuleScopeApiCalls and noApiCallInDefine split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { moduleScopeApiFindings } from "../../src/lib/module-scope.ts";
import { report } from "./report.ts";

// The query is noModuleScopeApiCalls' and noApiCallInDefine's. Keep it in step with
// theirs.
export const noApiCallInDefine = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_MODULE"),
  run(node) {
    report(moduleScopeApiFindings(node));
  },
});
