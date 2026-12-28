// A rule over facts whose code fix leaves a file that needs the next one, for
// test/file-memory.test.ts: Biome lints each fixed text again at the same path, in one process.
import { createMutation, factory } from "@biomejs/runtime/plugin";
import { nodes } from "../../src/facts/nodes.ts";
import { rule } from "../../src/facts/rule.ts";

/** Reports each number below 9, with a fix that adds one to it. */
export const countsToNine = rule((file, report) => {
  for (const node of nodes(file, "JS_NUMBER_LITERAL_EXPRESSION")) {
    const token = node.token("valueToken");
    if (!token || Number(token.text) >= 9) continue;
    const mutation = createMutation(node);
    mutation.replaceToken(
      token,
      factory.token("JS_NUMBER_LITERAL", `${Number(token.text) + 1}`),
    );
    report(node, "warning", `${token.text} is below 9`, {
      kind: "safe",
      message: "Add one.",
      mutation,
    });
  }
});
