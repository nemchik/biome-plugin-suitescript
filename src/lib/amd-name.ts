import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { classify } from "./classify.ts";
import { isDefineCall } from "./define.ts";
import { callArguments } from "./options.ts";
import type { SplitFinding } from "./split.ts";

/** A module id given to `define`: noAmdName's, or noAmdNameInScript's when unrunnable. */
export interface AmdName extends SplitFinding {
  node: AnyJsAstNode;
}

/**
 * The module id of a named `define(id, deps, factory)`, when the id is a string literal.
 * Unrunnable in the first `define` of a script with a valid `@NScriptType`, server or
 * client: NetSuite refuses its script record (docs/verification/results/
 * amd-module-loading.md, client-recalc-entry-point.md). A library, a script with an
 * implied type and a second `define` are not.
 */
export function amdName(call: JsCallExpression): AmdName | undefined {
  if (!isDefineCall(call)) return undefined;
  const args = callArguments(call);
  const [id] = args;
  if (args.length !== 3 || id?.kind !== "JS_STRING_LITERAL_EXPRESSION")
    return undefined;
  const file = classify(call);
  return { node: id, unrunnable: file.firstDefine && !!file.declaredType };
}
