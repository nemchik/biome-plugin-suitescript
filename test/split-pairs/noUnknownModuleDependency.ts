// Every finding noInvalidModules and noUnknownModuleDependency split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { invalidModules } from "../../src/lib/unknown-modules.ts";
import { report } from "./report.ts";

// The query is noInvalidModules', the wider of the two (noUnknownModuleDependency
// queries only calls: an import is never unrunnable). Keep it in step with theirs.
export const noUnknownModuleDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node, context) {
    report(invalidModules(node, context.filePath));
  },
});
