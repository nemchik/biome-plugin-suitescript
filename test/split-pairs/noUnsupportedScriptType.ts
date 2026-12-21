// Every finding requireScriptType and noUnsupportedScriptType split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { scriptTypeFindings } from "../../src/lib/script-type-tag.ts";
import { FILE_ROOTS } from "../../src/lib/tags.ts";
import { report } from "./report.ts";

// The query is requireScriptType's and noUnsupportedScriptType's. Keep it in step with
// theirs.
export const noUnsupportedScriptType = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    report(scriptTypeFindings(root));
  },
});
