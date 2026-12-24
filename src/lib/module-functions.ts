// The functions of a file, once each: what a rule that checks entry points walks.
import { type AnyJsAstNode, nodeKinds } from "@biomejs/runtime/plugin";
import { type FunctionNode, isAnyFunction, isFunction } from "./ast.ts";
import { classify } from "./classify.ts";
import { isDefineCall } from "./define.ts";

const VISITED = nodeKinds(
  "JS_ARROW_FUNCTION_EXPRESSION",
  "JS_CALL_EXPRESSION",
  "JS_FUNCTION_DECLARATION",
  "JS_FUNCTION_EXPRESSION",
  "JS_METHOD_OBJECT_MEMBER",
);

/**
 * Every function below `root`, in source order, but none in a later `define()` that is a
 * copy of the first: `classify` cannot tell the two apart (`firstDefine`), and only their
 * order can (#287).
 */
export function functionsOutsideDefineCopies(
  root: AnyJsAstNode,
): FunctionNode[] {
  const functions: FunctionNode[] = [];
  let seen = false;
  root.walk(VISITED, (node) => {
    if (isFunction(node)) functions.push(node);
    else if (isDefineCall(node) && classify(node).firstDefine) {
      if (seen) return false;
      seen = true;
    }
    return true;
  });
  return functions;
}

/** Whether `call` is the `define` NetSuite runs. */
export const isFirstDefine = (call: AnyJsAstNode | undefined): boolean =>
  isDefineCall(call) && classify(call).firstDefine;

/** Whether `fn` is the factory, inline or named, of the `define` NetSuite runs. */
export const isFactory = (fn: AnyJsAstNode | undefined): boolean =>
  !!fn &&
  (isFirstDefine(fn.parent?.parent?.parent) || classify(fn).namedFactory);

/** Whether `node` sits at module level: in no function, or only in the factory of the `define` NetSuite runs. */
export function isAtModuleLevel(node: AnyJsAstNode): boolean {
  const outer = node.ancestors().filter(isAnyFunction);
  return outer.length === 0 || (outer.length === 1 && isFactory(outer[0]));
}
