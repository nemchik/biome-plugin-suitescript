// Helpers over Biome's JS plugin AST: the file root, every node below one, and a function's
// name. What a file is (script or library, its
// script type and side) is src/lib/classify.ts's.
import type {
  AnyJsAstNode,
  JsArrowFunctionExpression,
  JsAstElement,
  JsAstToken,
  JsCallExpression,
  JsFunctionDeclaration,
  JsFunctionExpression,
  JsMethodObjectMember,
} from "@biomejs/runtime/plugin";
import { propertyKeyName } from "./options.ts";

/** Whether an element is a token (a leaf), not a node. */
export const isToken = (
  element: JsAstElement | undefined,
): element is JsAstToken =>
  !!element &&
  typeof (element as { children?: unknown }).children !== "function";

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
  if (fn.kind === "JS_METHOD_OBJECT_MEMBER") return propertyKeyName(fn);
  const parent = fn.parent;
  if (parent?.kind === "JS_PROPERTY_OBJECT_MEMBER")
    return propertyKeyName(parent);
  if (parent?.kind === "JS_INITIALIZER_CLAUSE")
    return parent.parent
      ?.children()
      .find((c) => c.kind === "JS_IDENTIFIER_BINDING")?.text;
  if (parent?.kind === "JS_ASSIGNMENT_EXPRESSION") {
    return assignedProperty(parent);
  }
  return undefined;
}

/** The property an assignment sets: `name` in `o.name = value`, undefined for a variable. */
export function assignedProperty(node: AnyJsAstNode): string | undefined {
  const target =
    node.kind === "JS_ASSIGNMENT_EXPRESSION" ? node.children()[0] : undefined;
  return target?.kind === "JS_STATIC_MEMBER_ASSIGNMENT"
    ? target.children()[1]?.text
    : undefined;
}

/**
 * The name `node` stores a value under: a variable it declares or assigns, an object
 * literal's property or a property it sets. Undefined for a node that stores nothing.
 */
export function storedName(node: AnyJsAstNode): string | undefined {
  if (node.kind === "JS_VARIABLE_DECLARATOR") return node.id?.text;
  if (node.kind === "JS_PROPERTY_OBJECT_MEMBER") return propertyKeyName(node);
  if (node.kind !== "JS_ASSIGNMENT_EXPRESSION") return undefined;
  // Any other target (`tokens[0]`, a pattern) by the text after its last dot.
  return assignedProperty(node) ?? node.children()[0]?.text.split(".").pop();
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

/** The kinds of `isFunction`, and what else has a body of its own, whose `return` leaves only that body. */
export const ANY_FUNCTION_KINDS = [
  ...FUNCTION_KINDS,
  "JS_FUNCTION_EXPORT_DEFAULT_DECLARATION",
  "JS_METHOD_CLASS_MEMBER",
  "JS_CONSTRUCTOR_CLASS_MEMBER",
  "JS_GETTER_CLASS_MEMBER",
  "JS_GETTER_OBJECT_MEMBER",
  "JS_SETTER_CLASS_MEMBER",
  "JS_SETTER_OBJECT_MEMBER",
];

/**
 * Whether `node` is a function of any kind: also a class's method or constructor, a getter
 * or a setter, which `isFunction` leaves out. A search for the function that a `return`
 * leaves needs it, or it goes past those to the function around them.
 */
export const isAnyFunction = (node: AnyJsAstNode): boolean =>
  ANY_FUNCTION_KINDS.includes(node.kind);

/**
 * The name a call calls by itself (`define` in `define(...)`); undefined when it calls
 * anything else. Unlike `callee.text`, it never reads all that a long chain has before a call.
 */
export function calledName(call: JsCallExpression): string | undefined {
  const { callee } = call;
  return callee?.kind === "JS_IDENTIFIER_EXPRESSION" ? callee.text : undefined;
}

/** The member a call calls (`load` in `record.load()`); undefined for any other callee. */
export function calledMember(call: JsCallExpression): string | undefined {
  const { callee } = call;
  return callee?.kind === "JS_STATIC_MEMBER_EXPRESSION"
    ? callee.member?.text
    : undefined;
}

/**
 * The name of what a call calls, on an object or not and with or without `.promise`:
 * `create` in `search.create()`, `search.create.promise()` and `create()`. A rule that
 * asks about every call asks this first: it is quicker than matching `calleeText`.
 */
export function calledFunction(call: JsCallExpression): string | undefined {
  const callee = withoutPromise(call.callee);
  if (callee?.kind === "JS_STATIC_MEMBER_EXPRESSION")
    return callee.member?.text;
  return callee?.kind === "JS_IDENTIFIER_EXPRESSION" ? callee.text : undefined;
}

/**
 * The name whose member a call calls, with or without `.promise`: `https` in
 * `https.get()` and `https.get.promise()`. Like `calledFunction`, a quick first test.
 */
export function calledObject(call: JsCallExpression): string | undefined {
  const object = calledOn(call);
  return object?.kind === "JS_IDENTIFIER_EXPRESSION" ? object.text : undefined;
}

/** The expression whose member a call calls, with or without `.promise`, or a bare callee itself. */
export function calledOn(call: JsCallExpression): AnyJsAstNode | undefined {
  const callee = withoutPromise(call.callee);
  return callee?.kind === "JS_STATIC_MEMBER_EXPRESSION"
    ? callee.object
    : callee;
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

/**
 * Every node below `node`, depth first in source order. A node's children are read only when
 * the caller asks for the node after it. A loop, since Biome's plugin runtime refuses a few
 * hundred nested calls, as many as the levels of a long `a + b + c` or `.then()` chain.
 */
export function* descendants(node: AnyJsAstNode): Generator<AnyJsAstNode> {
  const left = [node];
  for (let next = left.pop(); next; next = left.pop()) {
    if (next !== node) yield next;
    for (const child of next.children().toReversed()) left.push(child);
  }
}

/**
 * An expression on one line, for a message or to match. A member chain (`record.load`) is
 * built from its parts, because its own text has the line breaks and the comments between
 * them in it (#317), also through the calls in it (`search.create({}).run().each`). In
 * anything else each line break becomes a space. Every call of a chain has the text of all
 * before it, so do not ask this of each call in a file: calleeText is for that.
 */
export function oneLine(node: AnyJsAstNode): string {
  let current = node;
  let end = ""; // what stands after `current`
  for (;;) {
    const { text } = current;
    // Nothing stands between the parts, as in most calls.
    if (!/[\s/]/.test(text)) return text + end;
    if (
      current.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
      current.object &&
      current.member
    ) {
      end = `${current.operatorToken ?? "."}${current.member.text}${end}`;
      current = current.object;
    } else if (current.kind === "JS_CALL_EXPRESSION" && current.callee) {
      const { callee } = current;
      end = flat(text.slice(callee.text.length)) + end;
      current = callee;
    } else return flat(text) + end;
  }
}

const flat = (text: string): string =>
  text.includes("\n") ? text.replace(/\s*\n\s*/g, " ") : text;

/**
 * What a call calls, to match by its text (`https.get`, `JSON.parse`). Read it here and not
 * from `callee.text`, which holds the line breaks and comments of a call split over lines
 * (#323). Rules ask this of every call, and the text of each call in a long `.then()` chain
 * holds all before it, so only the last call before it is read, enough for `.run().each`.
 * Those further back are `()` alone: `().run().each` for `search.create({}).run().each`.
 */
export function calleeText(call: JsCallExpression): string {
  let current: AnyJsAstNode | undefined = call.callee;
  let calls = 0;
  let end = ""; // what stands after `current`
  for (; current; ) {
    if (
      current.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
      current.object &&
      current.member
    ) {
      end = `${current.operatorToken ?? "."}${current.member.text}${end}`;
      current = current.object;
    } else if (current.kind === "JS_CALL_EXPRESSION" && current.callee) {
      if (calls++ > 0) return `()${end}`;
      const { arguments: args, optionalChainToken, typeArguments } = current;
      end = `${optionalChainToken ?? ""}${flat(`${typeArguments?.text ?? ""}${args?.text ?? ""}`)}${end}`;
      current = current.callee;
    } else return flat(current.text) + end;
  }
  return end;
}
