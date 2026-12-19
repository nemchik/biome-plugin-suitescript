import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { callArguments } from "./options.ts";
import { descendants } from "./script-side.ts";

/**
 * The `require([...], callback)` calls in a file that calls `define()` nowhere: a file
 * whose module is a `require` call instead of a `define`. A `require` inside a
 * `define()` callback is legitimate and never returned.
 */
export function requiresInsteadOfDefine(root: AnyJsAstNode): AnyJsAstNode[] {
  const calls = [...descendants(root)].filter(
    (n) => n.kind === "JS_CALL_EXPRESSION",
  );
  if (calls.some((c) => c.callee?.text === "define")) return [];
  return calls.filter((call) => {
    if (call.callee?.text !== "require") return false;
    const [deps, callback] = callArguments(call);
    return deps?.kind === "JS_ARRAY_EXPRESSION" && !!callback;
  });
}
