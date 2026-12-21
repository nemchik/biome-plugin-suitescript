// Every finding noModuleScopeApiCalls and noApiCallInDefine split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { moduleScopeApiFindings } from "../../src/lib/module-scope.ts";
import { report } from "./report.ts";

export const noApiCallInDefine = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    report(moduleScopeApiFindings(node));
  },
});
