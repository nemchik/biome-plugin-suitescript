// Every finding requireApiVersion and requireValidApiVersion split
// (test/split-pairs.test.ts).
import { ast, defineRule } from "@biomejs/runtime/plugin";
import { apiVersionFindings } from "../../src/lib/api-version-tag.ts";
import { FILE_ROOTS } from "../../src/lib/tags.ts";
import { report } from "./report.ts";

export const requireValidApiVersion = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    report(apiVersionFindings(root));
  },
});
