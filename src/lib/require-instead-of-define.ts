import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { descendants } from "./ast.ts";
import { hasModuleSyntax } from "./biome-modules.ts";
import { classify } from "./classify.ts";
import { isCallNamedDefine } from "./define.ts";
import { callArguments } from "./options.ts";
import type { SplitFinding } from "./split.ts";
import { rootItems } from "./tags.ts";

/**
 * A top-level `require` in place of `define`: requireDefine's, or
 * requireDefineInScript's when unrunnable.
 */
export interface RequireInsteadOfDefine extends SplitFinding {
  node: AnyJsAstNode;
}

/**
 * The top-level `require([...], callback)` statements of a file that calls `define()`
 * nowhere, not even one of its own, which may pass the call on to NetSuite's: a file
 * whose module is a `require` call instead of a `define`. A `require` anywhere else (inside a function, or inside a `define()` callback) is not a `require`
 * in place of `define`. Neither is one in an ES module source (an `import` or `export`
 * at the top level): its compiler wraps the whole file in a `define`, so its `require`
 * calls run inside that `define` too. Unrunnable in a script with a valid
 * `@NScriptType`, server or client: NetSuite refuses its script record
 * (docs/verification/results/unrunnable-entry-scripts.md, client-recalc-entry-point.md).
 * Not in a library, which loads as `undefined`, or a script with an implied type.
 */
export function requiresInsteadOfDefine(
  root: AnyJsAstNode,
): RequireInsteadOfDefine[] {
  if (hasModuleSyntax(root)) return [];
  if ([...descendants(root)].some(isCallNamedDefine)) return [];
  const unrunnable = !!classify(root).declaredType;
  return rootItems(root).flatMap((item): RequireInsteadOfDefine[] => {
    if (item.kind !== "JS_EXPRESSION_STATEMENT") return [];
    const call = item.children()[0];
    if (
      call?.kind !== "JS_CALL_EXPRESSION" ||
      call.callee?.text !== "require"
    ) {
      return [];
    }
    const [deps, callback] = callArguments(call);
    return deps?.kind === "JS_ARRAY_EXPRESSION" && callback
      ? [{ node: call, unrunnable }]
      : [];
  });
}
