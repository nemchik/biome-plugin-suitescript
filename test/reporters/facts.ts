// Two rules that read the same facts (src/facts/) and report what they got for each call, for
// test/file-memory.test.ts.
import { calls } from "../../src/facts/calls.ts";
import { comments } from "../../src/facts/comments.ts";
import { type File, fact } from "../../src/facts/fact.ts";
import { nodes } from "../../src/facts/nodes.ts";
import { rule } from "../../src/facts/rule.ts";

/** How many files one copy of this module has worked the fact out for. */
let files = 0;

const counted = fact((file) => {
  files++;
  return { files, text: file.root.children().at(-1)?.text.split("\n")[0] };
});

const reports = () =>
  rule((file, report) => {
    for (const { node } of calls(file)) {
      const { files: worked, text } = counted(file);
      report(node, "information", `${worked} ${text}`);
    }
  });

export const first = reports();
export const second = reports();

/** What each fact of src/facts/ gave the rule before. */
let before: unknown[] = [];
const read = (file: File) => [
  calls(file),
  comments(file),
  nodes(file, "JS_CALL_EXPRESSION"),
];

// Biome calls a plugin's exports in the order of their names.
export const reads = rule((file) => {
  before = read(file);
});
export const readsAgain = rule((file, report) => {
  if (read(file).some((answer, i) => answer !== before[i]))
    report(file.root, "error", "a fact was worked out again");
});
