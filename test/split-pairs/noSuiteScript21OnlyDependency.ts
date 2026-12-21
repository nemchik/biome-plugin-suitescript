// Every finding noSuiteScript21OnlyModule and noSuiteScript21OnlyDependency split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { suiteScript21OnlyDependencies } from "../../src/lib/suitescript-21-only.ts";
import { report } from "./report.ts";

export const noSuiteScript21OnlyDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node) {
    report(suiteScript21OnlyDependencies(node));
  },
});
