import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  calledMember,
  descendants,
  isAnyFunction,
  oneLine,
} from "../lib/ast.ts";
import { declarationOf, initializerOf } from "../lib/bindings.ts";
import { isEntryPoint } from "../lib/entry-point-lookup.ts";
import { defineRule } from "../lib/file.ts";
import { isOwnObject } from "../lib/traced-object.ts";

const RESULTS = /\.getRange\(/;
const isGetInputData = (name: string) => name === "getInputData";

// Tier 3, Oracle's map/reduce best practices page: "if you run a search within the
// getInputData function and return the results (for example, as an array), there is a
// greater risk that the search will time out. Instead, you should use one of the following
// approaches": return a search object, or a reference to a saved search. The code works
// until the search is too slow, so `warn`, and Oracle states what to do instead, so
// `recommended` (docs/rule-priority.md). The time-out is unverified. Detects
// `.getRange()` results returned directly or through a variable, by getInputData itself,
// also one with another name that the module returns, exports or sets on `exports` as getInputData (`isEntryPoint`): a
// callback or a helper inside it returns to its own caller. A `getRange()` of one of the project's
// own objects is left out (#390).
export const noGetRangeAsInputData = defineRule({
  query: ast("JS_RETURN_STATEMENT", { semantic: true }),
  run(node, { model }) {
    const argument = node.children()[0];
    if (!argument) return;
    const value = initializerOf(declarationOf(argument, model)) ?? argument;
    if (!RESULTS.test(oneLine(value))) return;
    const fn = node.ancestors().find(isAnyFunction);
    if (!fn || !isEntryPoint(fn, model, isGetInputData)) return;
    const readsResults = [value, ...descendants(value)].some(
      (n) =>
        n.kind === "JS_CALL_EXPRESSION" &&
        calledMember(n) === "getRange" &&
        !isOwnObject(n.callee?.children()[0], model),
    );
    if (!readsResults) return;
    registerDiagnostic(
      argument,
      "warning",
      "Return the search object from getInputData instead of its results.",
    );
  },
});
