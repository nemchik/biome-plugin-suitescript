// Every finding entryPoints and requireEntryPoint split (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { entryPointFindings } from "../../src/lib/missing-entry-point.ts";
import { report } from "./report.ts";

export const requireEntryPoint = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_MODULE"),
  run(node) {
    report(entryPointFindings(node));
  },
});
