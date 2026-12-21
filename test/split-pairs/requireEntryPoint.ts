// Every finding entryPoints and requireEntryPoint split (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { entryPointFindings } from "../../src/lib/entry-point-findings.ts";
import { report } from "./report.ts";

// The query is entryPoints', the wider of the two (requireEntryPoint queries only calls:
// an ES module is never unrunnable). Keep it in step with theirs.
export const requireEntryPoint = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_MODULE"),
  run(node) {
    report(entryPointFindings(node));
  },
});
