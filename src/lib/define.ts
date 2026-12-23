import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { descendants, fileRoot, isFunction } from "./ast.ts";
import {
  constInitializer,
  declaresGlobal,
  initializerOf,
  unwrap,
} from "./bindings.ts";
import { stringValue } from "./options.ts";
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

/**
 * Whether the `define` that `binding` declares is given NetSuite's: it is initialised with
 * it (`const define = globalThis.define`), or is a parameter of a function called where it
 * stands with it (`(function (define) {})(typeof define === "function" ? define : shim)`).
 * Any mention counts, since `minimal` never guesses (ADR 0016).
 */
function isGivenGlobal(binding: AnyJsAstNode): boolean {
  let given = initializerOf(binding)?.text;
  if (binding.parent?.kind !== "JS_VARIABLE_DECLARATOR") {
    const fn = binding.ancestors().find(isFunction);
    let call = fn?.parent;
    while (call?.kind === "JS_PARENTHESIZED_EXPRESSION") call = call.parent;
    if (
      call?.kind === "JS_CALL_EXPRESSION" &&
      unwrap(call.callee)?.text === fn?.text
    )
      given = call.arguments?.text;
  }
  return (
    !!given &&
    /(?<![\w$.])(?:(?:global|globalThis|self|window)\.)?define\b/.test(given)
  );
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

/** Whether a block inside `node`, but not a function in it, has a `var define` of its own. */
function hoistsOwnDefine(node: AnyJsAstNode): boolean {
  return node
    .children()
    .some(
      (c) =>
        !isFunction(c) &&
        ((c.kind.endsWith("VARIABLE_DECLARATION") &&
          /^var\b/.test(c.text.trimStart()) &&
          declaresOwnDefine(c)) ||
          hoistsOwnDefine(c)),
    );
}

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
  return (
    node?.kind === "JS_CALL_EXPRESSION" &&
    node.callee?.text === "define" &&
    !node
      .ancestors()
      .some(
        (a) =>
          a.children().some(declaresOwnDefine) ||
          (a.kind === "JS_FUNCTION_BODY" && hoistsOwnDefine(a)),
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
