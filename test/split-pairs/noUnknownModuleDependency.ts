// Every finding noUnknownModules and noUnknownModuleDependency split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { invalidModules } from "../../src/lib/unknown-modules.ts";
import { report } from "./report.ts";

// The query is noUnknownModules' and noUnknownModuleDependency's. Keep it in step with
// theirs.
export const noUnknownModuleDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT", "JS_EXPORT"),
  run(node, context) {
    report(invalidModules(node, context.filePath));
  },
});
