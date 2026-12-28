// Reports what an old helper (`perFile` of src/lib/file.ts) remembers about a file, to an old rule
// and to a rule over facts, which share it, for test/file-memory.test.ts.
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calls } from "../../src/facts/calls.ts";
import { rule } from "../../src/facts/rule.ts";
import { defineRule, perFile } from "../../src/lib/file.ts";
import { fileComments } from "../../src/lib/tags.ts";

/** How many files one copy of this module has worked an answer out for. */
let files = 0;

const answer = perFile((root) => {
  files++;
  return { files, text: fileComments(root)[0]?.text.slice("// ".length) };
});

export const overFacts = rule((file, report) => {
  for (const { node } of calls(file)) {
    const { files: worked, text } = answer(node);
    report(node, "information", `${worked} ${text}`);
  }
});

export const old = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const { files: worked, text } = answer(node);
    registerDiagnostic(node, "information", `${worked} ${text}`);
  },
});
