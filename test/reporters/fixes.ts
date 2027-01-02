// A rule over facts whose code fix leaves a file that needs the next one, for
// test/file-memory.test.ts: Biome lints each fixed text again at the same path, in one process.
import { createMutation, factory, nodeKinds } from "@biomejs/runtime/plugin";
import { nodes } from "../../src/facts/nodes.ts";
import { rule } from "../../src/facts/rule.ts";
import { perFile } from "../../src/lib/file.ts";

const NUMBERS = nodeKinds("JS_NUMBER_LITERAL_EXPRESSION");

/** The numbers as an old helper finds them: one of an earlier text would never get to 9. */
const values = perFile((root) =>
  root.descendants(NUMBERS).map(({ text }) => Number(text)),
);

/** Reports each number below 9, with a fix that adds one to it. */
export const countsToNine = rule((file, report) => {
  const found = nodes(file, "JS_NUMBER_LITERAL_EXPRESSION");
  for (const [i, node] of found.entries()) {
    const token = node.token("valueToken");
    const value = values(node)[i] ?? 9;
    if (!token || value >= 9) continue;
    const mutation = createMutation(node);
    mutation.replaceToken(
      token,
      factory.token("JS_NUMBER_LITERAL", `${value + 1}`),
    );
    report(node, "warning", `${value} is below 9`, {
      kind: "safe",
      message: "Add one.",
      mutation,
    });
  }
});
