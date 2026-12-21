// Every finding noAmdName and noAmdNameInScript split (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { amdName } from "../../src/lib/amd-name.ts";
import { report } from "./report.ts";

// The query is noAmdName's and noAmdNameInScript's. Keep it in step with theirs.
export const noAmdNameInScript = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const found = amdName(node);
    report(found ? [found] : []);
  },
});
