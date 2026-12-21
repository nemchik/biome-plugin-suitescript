// Every finding noInvalidModules and noUnknownModuleDependency split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { invalidModules } from "../../src/lib/unknown-modules.ts";
import { report } from "./report.ts";

export const noUnknownModuleDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node, context) {
    report(invalidModules(node, context.filePath));
  },
});
