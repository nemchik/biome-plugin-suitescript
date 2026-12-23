import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  descendants,
  enclosingFunctionNames,
  isFunction,
  oneLine,
} from "../lib/ast.ts";

const RESULTS = /\.getRange\(/;

// Tier 3, Oracle's map/reduce best practices page: "if you run a search within the
// getInputData function and return the results (for example, as an array), there is a
// greater risk that the search will time out. Instead, you should use one of the following
// approaches": return a search object, or a reference to a saved search. The code works
// until the search is too slow, so `warn`, and Oracle states what to do instead, so
// `recommended` (docs/rule-priority.md). The time-out is unverified. Detects
// `.getRange()` results returned directly or through a local variable.
export const noGetRangeAsInputData = defineRule({
  query: ast("JS_RETURN_STATEMENT"),
  run(node) {
    if (!enclosingFunctionNames(node).includes("getInputData")) return;
    const argument = node.children()[0];
    if (!argument) return;
    let flagged = RESULTS.test(oneLine(argument));
    if (!flagged && argument.kind === "JS_IDENTIFIER_EXPRESSION") {
      const fn = node.ancestors().find(isFunction);
      for (const d of fn ? descendants(fn) : []) {
        if (d.kind !== "JS_VARIABLE_DECLARATOR") continue;
        const id = d.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING");
        const init = d
          .children()
          .find((c) => c.kind === "JS_INITIALIZER_CLAUSE")
          ?.children()[0];
        if (id?.text === argument.text && init && RESULTS.test(oneLine(init)))
          flagged = true;
      }
    }
    if (flagged) {
      registerDiagnostic(
        argument,
        "warning",
        "Return the search object from getInputData instead of its results.",
      );
    }
  },
});
