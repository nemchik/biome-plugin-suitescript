import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { isDefineCall } from "./define.ts";
import { callArguments } from "./options.ts";

/** The module id of a named `define(id, deps, factory)`, when the id is a string literal. */
export function amdName(call: JsCallExpression): AnyJsAstNode | undefined {
  if (!isDefineCall(call)) return undefined;
  const args = callArguments(call);
  const [id] = args;
  return args.length === 3 && id?.kind === "JS_STRING_LITERAL_EXPRESSION"
    ? id
    : undefined;
}
