// A bundle as scripts/bundle.ts makes one, of rules that report every call and two of which
// fail on one, for test/shared-walk.test.ts.
import { ast, type JsCallExpression } from "@biomejs/runtime/plugin";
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

const nest = (calls: number): number => (calls ? 1 + nest(calls - 1) : 0);

const [walk, first, throws, nests, last] = together([
  reports("first"),
  reports("throws", (call) => {
    if (call === "throw_()") throw new Error("thrown");
  }),
  // Biome refuses more than 512 nested calls, and no `catch` sees that.
  reports("nests", (call) => {
    if (call === "nest()") nest(600);
  }),
  reports("last"),
]);

export {
  first as "rules/first",
  last as "rules/last",
  nests as "rules/nests",
  throws as "rules/throws",
  walk as "rules",
};
