// A bundle as scripts/bundle.ts makes one, of rules that report every call, some of which fail
// on one, for test/shared-walk.test.ts. Two of them are rules over facts (src/facts/).
import { ast, type JsCallExpression } from "@biomejs/runtime/plugin";
import { calls } from "../../src/facts/calls.ts";
import { rule } from "../../src/facts/rule.ts";
import { defineRule } from "../../src/lib/file.ts";
import { registerDiagnostic, together } from "../../src/lib/walk.ts";

const reports = (name: string, before: (call: string) => void = () => {}) =>
  defineRule({
    query: ast("JS_CALL_EXPRESSION"),
    run(node: JsCallExpression) {
      before(node.text);
      registerDiagnostic(node, "information", `${name} ${node.text}`);
    },
  });

const readsFacts = (name: string, before: (call: string) => void = () => {}) =>
  rule((file, report) => {
    for (const { node } of calls(file)) {
      before(node.text);
      report(node, "information", `${name} ${node.text}`);
    }
  });

const throwsOnOne = (call: string) => {
  if (call === "throw_()") throw new Error("thrown");
};

const nest = (depth: number): number => (depth ? 1 + nest(depth - 1) : 0);

// Biome refuses more than 512 nested calls, and no `catch` sees that.
const nestsOnOne = (call: string) => {
  if (call === "nest()") nest(600);
};

const [walk, facts, factsFail, first, throws, nests, last] = together([
  readsFacts("facts"),
  readsFacts("factsFail", (call) => {
    throwsOnOne(call);
    nestsOnOne(call);
  }),
  reports("first"),
  reports("throws", throwsOnOne),
  reports("nests", nestsOnOne),
  reports("last"),
]);

export {
  facts as "rules/facts",
  factsFail as "rules/factsFail",
  first as "rules/first",
  last as "rules/last",
  nests as "rules/nests",
  throws as "rules/throws",
  walk as "rules",
};
