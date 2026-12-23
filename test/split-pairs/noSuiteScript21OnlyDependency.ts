// Every finding noSuiteScript21OnlyModule and noSuiteScript21OnlyDependency split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { suiteScript21OnlyDependencies } from "../../src/lib/suitescript-21-only.ts";
import { report } from "./report.ts";

// The query is noSuiteScript21OnlyModule's and noSuiteScript21OnlyDependency's. Keep it
// in step with theirs.
export const noSuiteScript21OnlyDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT", "JS_EXPORT"),
  run(node, context) {
    report(suiteScript21OnlyDependencies(node, context.filePath));
  },
});
