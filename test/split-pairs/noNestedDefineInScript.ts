// Every finding noMultipleDefine and noNestedDefineInScript split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { extraDefines } from "../../src/lib/extra-defines.ts";
import { report } from "./report.ts";

// The query is noMultipleDefine's and noNestedDefineInScript's. Keep it in step with
// theirs.
export const noNestedDefineInScript = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT", { semantic: true }),
  run(root, { model }) {
    report(extraDefines(root, model));
  },
});
