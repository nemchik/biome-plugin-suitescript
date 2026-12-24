// Reports what a rule remembers about a file (src/lib/file.ts), for test/file-memory.test.ts.
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule, perFile } from "../../src/lib/file.ts";

/** How many files one copy of this module has worked an answer out for. */
let files = 0;

const answer = perFile((root) => {
  files++;
  return { files, text: root.children().at(-1)?.text.split("\n")[0] };
});

export const fileMemory = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const { files: worked, text } = answer(node);
    registerDiagnostic(node, "information", `${worked} ${files} ${text}`);
  },
});
