import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { callArguments } from "./options.ts";
import { descendants } from "./script-side.ts";
import { rootItems } from "./tags.ts";

/**
 * The top-level `require([...], callback)` statements of a file that calls `define()`
 * nowhere: a file whose module is a `require` call instead of a `define`. A `require`
 * anywhere else (inside a function, or inside a `define()` callback) is not a `require`
 * in place of `define`. Neither is one in an ES module source (an `import` or `export`
 * at the top level): its compiler wraps the whole file in a `define`, so its `require`
 * calls run inside that `define` too.
 */
export function requiresInsteadOfDefine(root: AnyJsAstNode): AnyJsAstNode[] {
  const items = rootItems(root);
  if (items.some((i) => i.kind === "JS_IMPORT" || i.kind === "JS_EXPORT")) {
    return [];
  }
  const callsDefine = [...descendants(root)].some(
    (n) => n.kind === "JS_CALL_EXPRESSION" && n.callee?.text === "define",
  );
  if (callsDefine) return [];
  return items.flatMap((item) => {
    if (item.kind !== "JS_EXPRESSION_STATEMENT") return [];
    const call = item.children()[0];
    if (
      call?.kind !== "JS_CALL_EXPRESSION" ||
      call.callee?.text !== "require"
    ) {
      return [];
    }
    const [deps, callback] = callArguments(call);
    return deps?.kind === "JS_ARRAY_EXPRESSION" && callback ? [call] : [];
  });
}
