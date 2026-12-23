import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { stringValue } from "./options.ts";

const FUNCTION_KINDS = [
  "JS_FUNCTION_EXPRESSION",
  "JS_ARROW_FUNCTION_EXPRESSION",
];

const BINDING_KINDS: string[] = [
  "JS_IDENTIFIER_BINDING",
  "JS_OBJECT_BINDING_PATTERN",
  "JS_ARRAY_BINDING_PATTERN",
];

/** True for a call to `define(...)`. */
export function isDefineCall(
  node: AnyJsAstNode | undefined,
): node is JsCallExpression {
  return node?.kind === "JS_CALL_EXPRESSION" && node.callee?.text === "define";
}

export interface Dependency {
  /** Module name without quotes, when the dependency is a string literal. */
  name: string | undefined;
  nameNode: AnyJsAstNode | undefined;
  /** The callback parameter / import binding bound to the module. */
  param: AnyJsAstNode | undefined;
}

export interface ParsedDefine {
  call: JsCallExpression;
  id: AnyJsAstNode | undefined;
  deps: AnyJsAstNode;
  elements: readonly AnyJsAstNode[];
  callback: AnyJsAstNode;
  /** The parameters before any rest parameter; undefined for a destructured one. */
  params: (AnyJsAstNode | undefined)[];
  /** The same parameters by position, with a destructured one as its pattern. */
  bindings: (AnyJsAstNode | undefined)[];
  /** Whether a rest parameter (`...modules`) receives every dependency after `params`. */
  rest: boolean;
  body: AnyJsAstNode | undefined;
}

/**
 * The array literal a variable is initialised with, for `var dependencies = [...]`
 * followed by `define(dependencies, ...)`. The first matching declaration in the
 * file wins; a variable that is not an array literal is not resolved.
 */
function declaredArray(
  from: AnyJsAstNode,
  name: string,
): AnyJsAstNode | undefined {
  const root = [...from.ancestors()].at(-1);
  const visit = (node: AnyJsAstNode): AnyJsAstNode | undefined => {
    if (node.kind === "JS_VARIABLE_DECLARATOR") {
      const children = node.children();
      const id = children.find((c) => c.kind === "JS_IDENTIFIER_BINDING");
      const init = children.find((c) => c.kind === "JS_INITIALIZER_CLAUSE");
      const value = init?.children()[0];
      if (id?.text === name && value?.kind === "JS_ARRAY_EXPRESSION") {
        return value;
      }
    }
    for (const child of node.children()) {
      const found = visit(child);
      if (found) return found;
    }
    return undefined;
  };
  return root ? visit(root) : undefined;
}

/**
 * Parses an AMD `define([...], function (...) {})` call.
 *
 * Returns undefined unless `call` is `define(...)` with a dependency array (a
 * literal, or a variable initialised with one) followed by a function callback (the
 * optional leading module id is allowed).
 */
export function parseDefine(call: JsCallExpression): ParsedDefine | undefined {
  if (!isDefineCall(call)) return undefined;

  const args = call.arguments?.children()[0]?.children() ?? [];
  if (args.length < 2 || args.length > 3) return undefined;

  const parsed = parseFactory(call, args.at(-2), args.at(-1));
  return parsed && { ...parsed, id: args.length === 3 ? args[0] : undefined };
}

/** The dependencies and callback of `call`: a `define`, or a `require([...], callback)`. */
export function parseFactory(
  call: JsCallExpression,
  given: AnyJsAstNode | undefined,
  callback: AnyJsAstNode | undefined,
): Omit<ParsedDefine, "id"> | undefined {
  if (!given || !callback) return undefined;
  const deps =
    given.kind === "JS_IDENTIFIER_EXPRESSION"
      ? declaredArray(call, given.text)
      : given;
  if (deps?.kind !== "JS_ARRAY_EXPRESSION") return undefined;
  if (!FUNCTION_KINDS.includes(callback.kind)) return undefined;

  const elements = deps.children()[0]?.children() ?? [];

  const callbackChildren = callback.children();
  let bindings: (AnyJsAstNode | undefined)[] = [];
  let rest = false;
  const parameters = callbackChildren.find((c) => c.kind === "JS_PARAMETERS");
  if (parameters) {
    // A TypeScript `this` parameter only states a type: it takes no argument.
    const all = (parameters.children()[0]?.children() ?? []).filter(
      (p) => p.kind !== "TS_THIS_PARAMETER",
    );
    const positional = all.filter((p) => p.kind !== "JS_REST_PARAMETER");
    rest = positional.length < all.length;
    bindings = positional.map((p) =>
      p.kind === "JS_FORMAL_PARAMETER"
        ? p.children().find((c) => BINDING_KINDS.includes(c.kind))
        : undefined,
    );
  } else if (callback.kind === "JS_ARROW_FUNCTION_EXPRESSION") {
    // `x => ...` has a bare identifier binding instead of a parameter list.
    const single = callbackChildren.find(
      (c) => c.kind === "JS_IDENTIFIER_BINDING",
    );
    if (single) bindings = [single];
  }
  const params = bindings.map((b) =>
    b?.kind === "JS_IDENTIFIER_BINDING" ? b : undefined,
  );

  const body = callbackChildren.find(
    (c) =>
      c.kind === "JS_FUNCTION_BODY" ||
      (c.kind.endsWith("_EXPRESSION") && c !== parameters),
  );

  return {
    bindings,
    body,
    call,
    callback,
    deps,
    elements,
    params,
    rest,
  };
}

/** Pairs each dependency string with its callback parameter, by position. */
export function pairs(def: ParsedDefine): Dependency[] {
  const length = Math.max(def.elements.length, def.params.length);
  const out: Dependency[] = [];
  for (let i = 0; i < length; i++) {
    const element = def.elements[i];
    const isString = element?.kind === "JS_STRING_LITERAL_EXPRESSION";
    out.push({
      name: stringValue(element),
      nameNode: isString ? element : undefined,
      param: def.params[i],
    });
  }
  return out;
}
