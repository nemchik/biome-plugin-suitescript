import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledFunction, calleeText, isFunction } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { callArguments } from "../lib/options.ts";

const EACH = /\.(run|iterator)\(\)\.each(\.promise)?$/;

/** Whether a function body returns a value, ignoring nested functions. */
function returnsValue(node: AnyJsAstNode): boolean {
  for (const child of node.children()) {
    if (isFunction(child)) continue;
    if (child.kind === "JS_RETURN_STATEMENT" && child.children()[0])
      return true;
    if (returnsValue(child)) return true;
  }
  return false;
}

// Oracle's upgrade skill: "`.each()` callback must return `true` to continue
// (stops on `false`)". A callback that never returns a value stops after the first
// row without an error. Only `.run().each` and `.iterator().each` are checked, and
// their `.each.promise` form: the type definitions repo's server-promise-apis
// verification (2026.2) shows its callback's return still controls the loop ("stop
// after 5" ran five callbacks), https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/server-promise-apis.md. A
// block body must return some value; an expression body that is a call (such as
// `ids.push(id)`) returns whatever the call does, which is not `true`.
// ADR 0013: `error`, because an `each` that stops after one result is a silent
// wrong result.
export const requireEachReturn = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (calledFunction(node) !== "each") return;
    if (!EACH.test(calleeText(node))) return;
    const callback = callArguments(node)[0];
    if (!callback || !isFunction(callback)) return;
    const body = callback.children().find((c) => c.kind === "JS_FUNCTION_BODY");
    const flagged = body
      ? !returnsValue(body)
      : callback.children().at(-1)?.kind === "JS_CALL_EXPRESSION";
    if (flagged) {
      registerDiagnostic(
        callback,
        "error",
        "The each() callback must return true to continue to the next row.",
      );
    }
  },
});
