// Helpers over Biome's JS plugin AST: the file root, every node below one, and the
// functions around a node and their names. What a file is (script or library, its
// script type and side) is src/lib/classify.ts's.
import type {
  AnyJsAstNode,
  JsArrowFunctionExpression,
  JsFunctionDeclaration,
  JsFunctionExpression,
  JsMethodObjectMember,
} from "@biomejs/runtime/plugin";
import { unquote } from "./options.ts";

/** The file root above `node`, or `node` itself when it is the root. */
export function fileRoot(node: AnyJsAstNode): AnyJsAstNode {
  return node.ancestors().at(-1) ?? node;
}

const FUNCTION_KINDS = [
  "JS_FUNCTION_DECLARATION",
  "JS_FUNCTION_EXPRESSION",
  "JS_ARROW_FUNCTION_EXPRESSION",
  "JS_METHOD_OBJECT_MEMBER",
];

/** The name a function is bound to: its declaration, variable, object key or `o.name =` target. */
export function functionName(fn: AnyJsAstNode): string | undefined {
  if (fn.kind === "JS_FUNCTION_DECLARATION")
    return fn.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING")?.text;
  if (fn.kind === "JS_METHOD_OBJECT_MEMBER") {
    const name = fn.children()[0]?.text;
    return name ? unquote(name) : undefined;
  }
  const parent = fn.parent;
  if (parent?.kind === "JS_PROPERTY_OBJECT_MEMBER") {
    const name = parent.children()[0]?.text;
    return name ? unquote(name) : undefined;
  }
  if (parent?.kind === "JS_INITIALIZER_CLAUSE")
    return parent.parent
      ?.children()
      .find((c) => c.kind === "JS_IDENTIFIER_BINDING")?.text;
  if (parent?.kind === "JS_ASSIGNMENT_EXPRESSION") {
    const target = parent.children()[0];
    if (target?.kind === "JS_STATIC_MEMBER_ASSIGNMENT")
      return target.children()[1]?.text;
  }
  return undefined;
}

/** Names of the functions enclosing `node`, innermost first. */
export function enclosingFunctionNames(node: AnyJsAstNode): string[] {
  return node
    .ancestors()
    .filter((a) => FUNCTION_KINDS.includes(a.kind))
    .map(functionName)
    .filter((n): n is string => !!n);
}

/** A declaration, expression, arrow function or method. */
export type FunctionNode =
  | JsArrowFunctionExpression
  | JsFunctionDeclaration
  | JsFunctionExpression
  | JsMethodObjectMember;

/** Whether `node` is a function: a declaration, expression, arrow function or method. */
export function isFunction(node: AnyJsAstNode): node is FunctionNode {
  return FUNCTION_KINDS.includes(node.kind);
}

/** `search.lookupFields` in `search.lookupFields.promise`; any other callee unchanged. */
export function withoutPromise(
  callee: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  return callee?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
    callee.member?.text === "promise"
    ? callee.object
    : callee;
}

/** Whether code reads the name `reference` as a value; if not, it is a TypeScript type. */
export const isReadAsValue = (reference: AnyJsAstNode): boolean =>
  reference.parent?.kind === "JS_IDENTIFIER_EXPRESSION" ||
  reference.parent?.kind === "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER";

/** Every node below `node`, depth first. */
export function* descendants(node: AnyJsAstNode): Generator<AnyJsAstNode> {
  for (const child of node.children()) {
    yield child;
    yield* descendants(child);
  }
}

/**
 * An expression as a message names it, on one line. A member chain (`record.load`) is
 * built from its parts, because its own text has the line breaks and the comments between
 * them in it (#317); in anything else each line break becomes a space.
 */
export function oneLine(node: AnyJsAstNode): string {
  if (node.kind === "JS_STATIC_MEMBER_EXPRESSION") {
    const [object, member] = node.children();
    if (object && member)
      return `${oneLine(object)}${node.operatorToken ?? "."}${member.text}`;
  }
  return node.text.replace(/\s*\n\s*/g, " ");
}
