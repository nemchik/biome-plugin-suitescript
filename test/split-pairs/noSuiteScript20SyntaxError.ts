// Every finding noModernSyntaxInSuiteScript20 and noSuiteScript20SyntaxError split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { modernSyntaxFindings } from "../../src/lib/modern-syntax.ts";
import { FILE_ROOTS } from "../../src/lib/tags.ts";
import { report } from "./report.ts";

// The query is noModernSyntaxInSuiteScript20's and noSuiteScript20SyntaxError's. Keep it
// in step with theirs.
export const noSuiteScript20SyntaxError = defineRule({
  query: ast(...FILE_ROOTS),
  run(root, context) {
    report(modernSyntaxFindings(root, context.filePath)?.findings);
  },
});
