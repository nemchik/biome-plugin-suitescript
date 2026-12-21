// Every finding noRequireInsteadOfDefine and requireDefineInScript split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { requiresInsteadOfDefine } from "../../src/lib/require-instead-of-define.ts";
import { report } from "./report.ts";

export const requireDefineInScript = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(root) {
    report(requiresInsteadOfDefine(root));
  },
});
