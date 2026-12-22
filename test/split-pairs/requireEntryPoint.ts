// Every finding noInvalidEntryPoints and requireEntryPoint split (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { entryPointFindings } from "../../src/lib/entry-point-findings.ts";
import { report } from "./report.ts";

// The query is noInvalidEntryPoints' and requireEntryPoint's. Keep it in step with theirs.
export const requireEntryPoint = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_MODULE"),
  run(node) {
    report(entryPointFindings(node));
  },
});
