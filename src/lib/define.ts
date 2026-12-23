import type {
  AnyJsAstNode,
  JsCallExpression,
  JsComputedMemberExpression,
  JsStaticMemberExpression,
} from "@biomejs/runtime/plugin";
import { descendants, fileRoot, isFunction } from "./ast.ts";
import {
  bareValue,
  constInitializer,
  declaresGlobal,
  initializerOf,
} from "./bindings.ts";
import { callArguments, stringValue } from "./options.ts";
import { parametersOf } from "./parameters.ts";

const FUNCTION_KINDS = [
  "JS_FUNCTION_DECLARATION", // only a named factory (parseNamedDefine)
  "JS_FUNCTION_EXPRESSION",
  "JS_ARROW_FUNCTION_EXPRESSION",
];

const BINDING_KINDS: string[] = [
  "JS_IDENTIFIER_BINDING",
  "JS_OBJECT_BINDING_PATTERN",
  "JS_ARRAY_BINDING_PATTERN",
];

// A declaration whose name the code beside it sees. It has parameters or members too, which
// only the code inside it sees.
const NAMED_KINDS = new Set([
  "JS_CLASS_DECLARATION",
  "JS_CLASS_EXPORT_DEFAULT_DECLARATION",
  "JS_FUNCTION_DECLARATION",
  "JS_FUNCTION_EXPORT_DEFAULT_DECLARATION",
]);

// What stands between a statement, or a part of a function's head, and the names it
// declares. Never an initializer or a body, whose names are not in scope outside it.
const DECLARING_KINDS = new Set([
  "JS_ARRAY_BINDING_PATTERN",
  "JS_ARRAY_BINDING_PATTERN_ELEMENT",
  "JS_ARRAY_BINDING_PATTERN_ELEMENT_LIST",
  "JS_ARRAY_BINDING_PATTERN_REST_ELEMENT",
  "JS_CASE_CLAUSE",
  "JS_CATCH_DECLARATION",
  "JS_CONSTRUCTOR_PARAMETERS",
  "JS_CONSTRUCTOR_PARAMETER_LIST",
  "JS_DEFAULT_CLAUSE",
  "JS_DEFAULT_IMPORT_SPECIFIER",
  "JS_EXPORT",
  "JS_EXPORT_DEFAULT_DECLARATION_CLAUSE",
  "JS_FORMAL_PARAMETER",
  "JS_FOR_VARIABLE_DECLARATION",
  "JS_IMPORT",
  "JS_IMPORT_COMBINED_CLAUSE",
  "JS_IMPORT_DEFAULT_CLAUSE",
  "JS_IMPORT_NAMED_CLAUSE",
  "JS_IMPORT_NAMESPACE_CLAUSE",
  "JS_NAMED_IMPORT_SPECIFIER",
  "JS_NAMED_IMPORT_SPECIFIERS",
  "JS_NAMED_IMPORT_SPECIFIER_LIST",
  "JS_NAMESPACE_IMPORT_SPECIFIER",
  "JS_OBJECT_BINDING_PATTERN",
  "JS_OBJECT_BINDING_PATTERN_PROPERTY",
  "JS_OBJECT_BINDING_PATTERN_PROPERTY_LIST",
  "JS_OBJECT_BINDING_PATTERN_REST",
  "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY",
  "JS_PARAMETERS",
  "JS_PARAMETER_LIST",
  "JS_REST_PARAMETER",
  "JS_SHORTHAND_NAMED_IMPORT_SPECIFIER",
  "JS_STATEMENT_LIST",
  "JS_VARIABLE_DECLARATION",
  "JS_VARIABLE_DECLARATION_CLAUSE",
  "JS_VARIABLE_DECLARATOR",
  "JS_VARIABLE_DECLARATOR_LIST",
  "JS_VARIABLE_STATEMENT",
  "TS_IMPORT_EQUALS_DECLARATION",
  "TS_PROPERTY_PARAMETER",
]);

// What holds the `var`s of the code directly in it: a function's body, a class's static
// block, a TypeScript namespace.
const VAR_SCOPES = new Set([
  "JS_FUNCTION_BODY",
  "JS_STATIC_INITIALIZATION_BLOCK_CLASS_MEMBER",
  "TS_MODULE_BLOCK",
]);

/** Whether an expression is the global object: one of its names, or `this` outside any function but an arrow. */
function isGlobalObject(node: AnyJsAstNode | undefined): boolean {
  const value = bareValue(node);
  if (value?.kind === "JS_THIS_EXPRESSION")
    return !value
      .ancestors()
      .some(
        (a) =>
          VAR_SCOPES.has(a.kind) &&
          a.parent?.kind !== "JS_ARROW_FUNCTION_EXPRESSION",
      );
  return (
    value?.kind === "JS_IDENTIFIER_EXPRESSION" &&
    /^(?:global|globalThis|self|window)$/.test(value.text)
  );
}

/** Whether `node` reads a member named `define`: `x.define` or `x["define"]`. */
const readsDefineMember = (
  node: AnyJsAstNode,
): node is JsStaticMemberExpression | JsComputedMemberExpression =>
  (node.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
    node.member?.text === "define") ||
  (node.kind === "JS_COMPUTED_MEMBER_EXPRESSION" &&
    stringValue(node.member) === "define");

/**
 * Whether the value of an expression can be NetSuite's `define`: the name (when `isGlobal`
 * says that it is the global's there), a member of the global object, or either result of
 * a condition (`typeof define === "function" ? define : shim`). Not what a call returns.
 */
function isGlobalDefine(
  node: AnyJsAstNode | undefined,
  isGlobal: (name: AnyJsAstNode) => boolean,
): boolean {
  const value = bareValue(node);
  if (!value) return false;
  if (readsDefineMember(value)) return isGlobalObject(value.object);
  switch (value.kind) {
    case "JS_IDENTIFIER_EXPRESSION":
      return value.text === "define" && isGlobal(value);
    case "JS_CONDITIONAL_EXPRESSION":
      return (
        isGlobalDefine(value.consequent, isGlobal) ||
        isGlobalDefine(value.alternate, isGlobal)
      );
    case "JS_LOGICAL_EXPRESSION":
      return (
        isGlobalDefine(value.right, isGlobal) ||
        (value.operatorToken !== "&&" && isGlobalDefine(value.left, isGlobal))
      );
    default:
      return false;
  }
}

/**
 * The argument a parameter gets when its function is called where it stands:
 * `(function (define) {})(x)`, `.call(this, x)` or `.apply(this, [x])`.
 */
function argumentGiven(parameter: AnyJsAstNode): AnyJsAstNode | undefined {
  const fn =
    parameter.kind === "JS_FORMAL_PARAMETER"
      ? parameter.parent?.parent?.parent
      : parameter.parent; // `define => ...`
  if (!fn || !isFunction(fn)) return undefined;
  const above = (node: AnyJsAstNode) =>
    node.ancestors().find((a) => a.kind !== "JS_PARENTHESIZED_EXPRESSION");
  const user = above(fn);
  const method =
    user?.kind === "JS_STATIC_MEMBER_EXPRESSION"
      ? user.member?.text
      : undefined;
  const call = user && method ? above(user) : user;
  // A function that is an argument is in the call's argument list, not in the call.
  if (call?.kind !== "JS_CALL_EXPRESSION") return undefined;
  let given = callArguments(call);
  if (method === "call") given = given.slice(1);
  else if (method === "apply")
    given =
      given[1]?.kind === "JS_ARRAY_EXPRESSION"
        ? (given[1].children()[0]?.children() ?? [])
        : [];
  else if (method) return undefined;
  const index = parametersOf(fn).findIndex((p) => p.text === parameter.text);
  // After a spread, the positions are unknown.
  return given.slice(0, index).some((g) => g.kind === "JS_SPREAD")
    ? undefined
    : given[index];
}

/**
 * Whether the `define` that `binding` declares is given NetSuite's: a variable initialised
 * with it (`const define = globalThis.define`, `const { define } = globalThis`), or a
 * parameter of a function called where it stands with it
 * (`(function (define) {})(typeof define === "function" ? define : shim)`).
 */
function isGivenGlobal(binding: AnyJsAstNode): boolean {
  const shorthand =
    binding.parent?.kind === "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY";
  // `{ define }`: binding -> property -> list -> pattern.
  const declared = shorthand ? binding.parent?.parent?.parent : binding;
  if (!declared) return false;
  if (declared.parent?.kind === "JS_VARIABLE_DECLARATOR") {
    const value = initializerOf(declared);
    // In `var define = define || shim` the name is the global's.
    return shorthand
      ? isGlobalObject(value)
      : isGlobalDefine(value, () => true);
  }
  const given = argumentGiven(
    declared.parent?.kind === "JS_FORMAL_PARAMETER"
      ? declared.parent
      : declared,
  );
  return shorthand
    ? isGlobalObject(given)
    : isGlobalDefine(given, (name) => !seesOwnDefine(name));
}

/** Whether `node` declares a `define` of the file's own for the code beside it. */
function declaresOwnDefine(node: AnyJsAstNode): boolean {
  if (node.kind === "JS_IDENTIFIER_BINDING")
    return (
      node.text === "define" && !declaresGlobal(node) && !isGivenGlobal(node)
    );
  if (NAMED_KINDS.has(node.kind))
    return node
      .children()
      .some((c) => c.kind === "JS_IDENTIFIER_BINDING" && c.text === "define");
  return (
    DECLARING_KINDS.has(node.kind) && node.children().some(declaresOwnDefine)
  );
}

/** Whether a block inside `node`, but not a scope of its own in it (VAR_SCOPES), has an own `var define`. */
function hoistsOwnDefine(node: AnyJsAstNode): boolean {
  return node
    .children()
    .some(
      (c) =>
        !VAR_SCOPES.has(c.kind) &&
        ((c.kind.endsWith("VARIABLE_DECLARATION") &&
          /^var\b/.test(c.text.trimStart()) &&
          declaresOwnDefine(c)) ||
          hoistsOwnDefine(c)),
    );
}

/** Whether the name `define` at `node` is one the file declares or imports. */
const seesOwnDefine = (node: AnyJsAstNode): boolean =>
  node
    .ancestors()
    .some(
      (a) =>
        a.children().some(declaresOwnDefine) ||
        (VAR_SCOPES.has(a.kind) && hoistsOwnDefine(a)),
    );

/** Whether `node` is a call written `define(...)`, NetSuite's or the file's own. */
export const isCallNamedDefine = (
  node: AnyJsAstNode | undefined,
): node is JsCallExpression =>
  node?.kind === "JS_CALL_EXPRESSION" && node.callee?.text === "define";

/**
 * Whether `node` calls NetSuite's `define` (RequireJS's global), not one the file
 * declares or imports: a parameter, function, variable, class or import named `define`
 * that is in scope there. A declaration of the global (declaresGlobal) is not the file's
 * own, and neither is one given the global (isGivenGlobal), or a `var` outside any function
 * in a block the call is not in:
 * `if (typeof define !== "function") { var define = require("amdefine")(module); }` runs
 * only where there is no global. It reads the syntax alone, since `classify`, which asks
 * for most rules, has no semantic model.
 */
export function isDefineCall(
  node: AnyJsAstNode | undefined,
): node is JsCallExpression {
  return isCallNamedDefine(node) && !seesOwnDefine(node);
}

/**
 * Whether `name` reads the global `define` for more than a call of it, a member of it or
 * its type: `wrap(define)`, but not `define([], f)`, `define.amd` or `typeof define`.
 */
function passesOnGlobal(name: AnyJsAstNode): boolean {
  if (name.kind !== "JS_REFERENCE_IDENTIFIER" || name.text !== "define")
    return false;
  const user = name.parent?.parent;
  const kept =
    user?.kind === "JS_STATIC_MEMBER_EXPRESSION" ||
    isCallNamedDefine(user) ||
    (user?.kind === "JS_UNARY_EXPRESSION" && /^typeof\b/.test(user.text));
  return !kept && !seesOwnDefine(name);
}

/**
 * Whether the file calls a `define` of its own that may hold NetSuite's in a way
 * isGivenGlobal does not follow (`function wrap(define) {}` and then `wrap(define)`): it
 * also passes on the global, reads a member named `define`, or destructures one, of any
 * object.
 */
export function hasUnclearDefine(root: AnyJsAstNode): boolean {
  const nodes = [...descendants(root)];
  return (
    nodes.some((n) => isCallNamedDefine(n) && !isDefineCall(n)) &&
    nodes.some(
      (n) =>
        readsDefineMember(n) ||
        passesOnGlobal(n) ||
        ((n.kind === "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY" ||
          n.kind === "JS_OBJECT_BINDING_PATTERN_PROPERTY") &&
          n.children()[0]?.text === "define"),
    )
  );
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

/** The arguments of a `define()` call with the two or three of the AMD shape. */
function defineArguments(
  call: JsCallExpression,
): readonly AnyJsAstNode[] | undefined {
  if (!isDefineCall(call)) return undefined;
  const args = call.arguments?.children()[0]?.children() ?? [];
  return args.length === 2 || args.length === 3 ? args : undefined;
}

/**
 * Parses an AMD `define([...], function (...) {})` call.
 *
 * Returns undefined unless `call` is `define(...)` with a dependency array (a
 * literal, or a variable initialised with one) followed by a function callback (the
 * optional leading module id is allowed).
 */
export function parseDefine(call: JsCallExpression): ParsedDefine | undefined {
  const args = defineArguments(call);
  if (!args) return undefined;

  const parsed = parseFactory(call, args.at(-2), args.at(-1));
  return parsed && { ...parsed, id: args.length === 3 ? args[0] : undefined };
}

/** The function declaration, or the `const` function or arrow, that `statement` names `name`. */
function functionNamed(
  statement: AnyJsAstNode,
  name: string,
): AnyJsAstNode | undefined {
  const isName = (c: AnyJsAstNode) =>
    c.kind === "JS_IDENTIFIER_BINDING" && c.text === name;
  if (statement.kind === "JS_FUNCTION_DECLARATION")
    return statement.children().some(isName) ? statement : undefined;
  if (statement.kind !== "JS_VARIABLE_STATEMENT") return undefined;
  const declarators = statement.children()[0]?.children()[0]?.children() ?? [];
  const value = constInitializer(
    declarators.flatMap((d) => d.children()).find(isName),
  );
  // Not one in parentheses, which nothing else here follows to its name.
  return value?.parent?.kind === "JS_INITIALIZER_CLAUSE" &&
    FUNCTION_KINDS.includes(value.kind)
    ? value
    : undefined;
}

/**
 * The function `name` holds at `call`, when it can hold no other: a function declaration
 * that is never assigned again, or a `const` function or arrow, in a block around the
 * call. Undefined when anything else in the file declares the name (a UMD wrapper's
 * `factory` parameter, say), even where the call cannot see it. It reads the syntax alone,
 * since `classify` has no semantic model.
 */
function functionAt(
  call: JsCallExpression,
  name: string,
): AnyJsAstNode | undefined {
  const found = call
    .ancestors()
    .filter(
      (a) => a.kind === "JS_STATEMENT_LIST" || a.kind === "JS_MODULE_ITEM_LIST",
    )
    .flatMap((list) => list.children())
    .map((statement) => functionNamed(statement, name))
    .find((fn) => fn !== undefined);
  if (!found) return undefined;
  // `const factory = function factory() {}` declares the name inside the function too.
  const ownName =
    found.kind === "JS_FUNCTION_EXPRESSION" &&
    found
      .children()
      .some((c) => c.kind === "JS_IDENTIFIER_BINDING" && c.text === name);
  let declarations = ownName ? -1 : 0;
  for (const n of descendants(fileRoot(call))) {
    if (n.kind === "JS_IDENTIFIER_ASSIGNMENT" && n.text === name)
      return undefined;
    if (n.kind === "JS_IDENTIFIER_BINDING" && n.text === name) declarations++;
  }
  return declarations === 1 ? found : undefined;
}

/**
 * Parses a `define([...], factory)` call whose factory is a function given by its name
 * (`functionAt`). Undefined for any other call, an inline factory's included: that is
 * `parseDefine`'s. `classify` and the entry point findings read what a named factory returns;
 * nothing matches its parameters to the dependencies.
 */
export function parseNamedDefine(
  call: JsCallExpression,
): Omit<ParsedDefine, "id"> | undefined {
  const args = defineArguments(call);
  const factory = args?.at(-1);
  if (!args || factory?.kind !== "JS_IDENTIFIER_EXPRESSION") return undefined;
  return parseFactory(call, args.at(-2), functionAt(call, factory.text));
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
  const all = parametersOf(callback);
  const positional = all.filter((p) => p.kind !== "JS_REST_PARAMETER");
  const rest = positional.length < all.length;
  const bindings = positional.map((p) =>
    p.kind === "JS_FORMAL_PARAMETER"
      ? p.children().find((c) => BINDING_KINDS.includes(c.kind))
      : p.kind === "JS_IDENTIFIER_BINDING"
        ? p // `x => ...`
        : undefined,
  );
  const params = bindings.map((b) =>
    b?.kind === "JS_IDENTIFIER_BINDING" ? b : undefined,
  );

  const body = callbackChildren.find(
    (c) => c.kind === "JS_FUNCTION_BODY" || c.kind.endsWith("_EXPRESSION"),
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
