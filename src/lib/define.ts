import {
  type AnyJsAstNode,
  type JsCallExpression,
  nodeKinds,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { calledName, fileRoot, isAnyFunction } from "./ast.ts";
import {
  bareValue,
  constInitializer,
  declarationOf,
  declaresGlobal,
} from "./bindings.ts";
import { perFile } from "./file.ts";
import {
  callArguments,
  LITERAL_ARGUMENT_KINDS,
  stringValue,
} from "./options.ts";
import {
  firstParameterOwner,
  isParameter,
  parametersOf,
} from "./parameters.ts";

const FUNCTION_KINDS = [
  "JS_FUNCTION_DECLARATION", // only a named factory (parseNamedDefine)
  "JS_FUNCTION_EXPRESSION",
  "JS_ARROW_FUNCTION_EXPRESSION",
];

// A last argument that is no factory, or that hides which argument is the last.
const NOT_A_FACTORY = [
  ...LITERAL_ARGUMENT_KINDS,
  "JS_BIGINT_LITERAL_EXPRESSION",
  "JS_BINARY_EXPRESSION", // "a" + "b"
  "JS_REGEX_LITERAL_EXPRESSION",
  "JS_SPREAD",
  "JS_TEMPLATE_EXPRESSION",
  "JS_UNARY_EXPRESSION", // -1, void 0
];

const BINDING_KINDS: string[] = [
  "JS_IDENTIFIER_BINDING",
  "JS_OBJECT_BINDING_PATTERN",
  "JS_ARRAY_BINDING_PATTERN",
];

// Every declared or imported name: a variable, parameter, function, class or import.
const BOUND_NAMES = nodeKinds("JS_IDENTIFIER_BINDING");
// The same, and every name something is assigned to.
const GIVEN_NAMES = nodeKinds(
  "JS_IDENTIFIER_ASSIGNMENT",
  "JS_IDENTIFIER_BINDING",
);
export const CALL_NODES = nodeKinds("JS_CALL_EXPRESSION");
const DECLARATORS = nodeKinds("JS_VARIABLE_DECLARATOR");

/**
 * Whether the file declares or imports `name` itself, anywhere, and not only NetSuite's
 * global of that name (declaresGlobal) or what `isGiven` says NetSuite gives it.
 */
export const declaresOwn = (
  root: AnyJsAstNode,
  name: string,
  isGiven: (binding: AnyJsAstNode) => boolean = () => false,
): boolean =>
  root
    .descendants(BOUND_NAMES)
    .some((n) => n.text === name && !declaresGlobal(n) && !isGiven(n));

/**
 * Whether the file around a node declares or imports a `define` of its own, anywhere: an
 * import, variable, function, class, parameter or destructured name. Then nothing says whose
 * `define` it calls, and every check that depends on one stays silent (#345). A declaration
 * of NetSuite's global (declaresGlobal) is not the file's own. It reads the syntax alone,
 * since `classify` has no semantic model.
 */
export const hasOwnDefine = perFile((root) => declaresOwn(root, "define"));

/**
 * Whether `receiver` may hold any module: the file has a `define` of its own, so nothing
 * reads which module a name it declares is bound to. A rule that leaves a module's calls
 * out leaves this one out too.
 */
export const mayBeAnyModule = (
  receiver: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean =>
  !!receiver && !!declarationOf(receiver, model) && hasOwnDefine(receiver);

/** Whether `node` calls NetSuite's `define`: never in a file with one of its own (hasOwnDefine). */
export function isDefineCall(
  node: AnyJsAstNode | undefined,
): node is JsCallExpression {
  return (
    node?.kind === "JS_CALL_EXPRESSION" &&
    calledName(node) === "define" &&
    !hasOwnDefine(node)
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
 * The array literals a file's variables are initialised with, by the variable's name, for
 * `var dependencies = [...]` followed by `define(dependencies, ...)`. The first such
 * declaration of a name in the file wins; a variable that is not an array literal is left out.
 */
const declaredArrays = perFile((root) => {
  const arrays = new Map<string, AnyJsAstNode>();
  for (const node of root.descendants(DECLARATORS)) {
    const children = node.children();
    const init = children.find((c) => c.kind === "JS_INITIALIZER_CLAUSE");
    const value = init?.children()[0];
    if (value?.kind !== "JS_ARRAY_EXPRESSION") continue;
    const id = children.find((c) => c.kind === "JS_IDENTIFIER_BINDING");
    if (id && !arrays.has(id.text)) arrays.set(id.text, value);
  }
  return arrays;
});

/** Every call named `define` in the file around a node, in source order, at any depth. */
const callsNamedDefine = perFile((root) =>
  root.descendants(CALL_NODES).filter((call) => calledName(call) === "define"),
);

/**
 * The calls of NetSuite's `define` in the file around a node: none in a file with one of its
 * own (isDefineCall).
 */
export const defineCalls = (node: AnyJsAstNode): readonly JsCallExpression[] =>
  hasOwnDefine(node) ? [] : callsNamedDefine(node);

/** The arguments of a call named `define` with the two or three of the AMD shape. */
function defineArguments(
  call: JsCallExpression,
): readonly AnyJsAstNode[] | undefined {
  if (calledName(call) !== "define") return undefined;
  const args = callArguments(call);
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
  return isDefineCall(call) ? parseDefineUnchecked(call) : undefined;
}

/**
 * `parseDefine` without asking whether the `define` is the file's own. That question reads
 * the whole file, so a caller that runs for every name in a file uses this, then asks
 * hasOwnDefine itself, last.
 */
export function parseDefineUnchecked(
  call: JsCallExpression,
): ParsedDefine | undefined {
  if (calledName(call) !== "define") return undefined;
  const only = onlyDefine(call);
  return only ? only.parsed : parse(call);
}

/**
 * A file's one call named `define`, parsed; undefined when it has none or several, which only
 * their text could tell apart. Rules ask for the `define` around every call in a file.
 */
const onlyDefine = perFile((root) => {
  const [call, second] = callsNamedDefine(root);
  return call && !second ? { parsed: parse(call) } : undefined;
});

function parse(call: JsCallExpression): ParsedDefine | undefined {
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
  for (const n of fileRoot(call).descendants(GIVEN_NAMES)) {
    if (n.text !== name) continue;
    if (n.kind === "JS_IDENTIFIER_ASSIGNMENT") return undefined;
    declarations++;
  }
  return declarations === 1 ? found : undefined;
}

/**
 * Parses a `define([...], factory)` call whose factory is a function given by its name
 * (`functionAt`). Undefined for any other call, an inline factory's included: that is
 * `parseDefine`'s. `classify` and the entry point findings read what a named factory returns,
 * and preferMatchingModuleNames its parameters.
 */
export function parseNamedDefine(
  call: JsCallExpression,
): Omit<ParsedDefine, "id"> | undefined {
  const args = isDefineCall(call) ? defineArguments(call) : undefined;
  const factory = args?.at(-1);
  if (!args || factory?.kind !== "JS_IDENTIFIER_EXPRESSION") return undefined;
  return parseFactory(call, args.at(-2), functionAt(call, factory.text));
}

/** The dependency list `given` to `call`: an array, or a variable that holds one. */
function dependencyList(
  call: JsCallExpression,
  given: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  const list =
    given?.kind === "JS_IDENTIFIER_EXPRESSION"
      ? declaredArrays(call).get(given.text)
      : given;
  return list?.kind === "JS_ARRAY_EXPRESSION" ? list : undefined;
}

/** What a dependency list holds. */
const elementsOf = (list: AnyJsAstNode): readonly AnyJsAstNode[] =>
  list.children()[0]?.children() ?? [];

/** The modules that the dependency list `given` to a `define` or `require` call names. */
export function listedModules(
  call: JsCallExpression,
  given: AnyJsAstNode | undefined,
): string[] {
  const list = dependencyList(call, given);
  return list
    ? elementsOf(list).flatMap((element) => stringValue(element) ?? [])
    : [];
}

/** The dependencies and callback of `call`: a `define`, or a `require([...], callback)`. */
export function parseFactory(
  call: JsCallExpression,
  given: AnyJsAstNode | undefined,
  callback: AnyJsAstNode | undefined,
): Omit<ParsedDefine, "id"> | undefined {
  if (!given || !callback) return undefined;
  const deps = dependencyList(call, given);
  if (!deps) return undefined;
  if (!FUNCTION_KINDS.includes(callback.kind)) return undefined;

  const elements = elementsOf(deps);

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

/**
 * The dependencies of `call`, a `define`: `parseDefine`'s pairs, or, when its factory is not an
 * inline function (a name, a call, an object, a function in parentheses), the array written in
 * the call, with no parameters. NetSuite loaded that array in a 2.1 Suitelet whichever of
 * these the factory was (docs/verification/results/define-list-any-factory.md). For any other
 * factory, such as a UMD wrapper's parameter, that is inferred from the same page.
 */
export function defineDependencies(call: JsCallExpression): Dependency[] {
  const def = parseDefine(call);
  if (def) return pairs(def);
  const args = isDefineCall(call) ? defineArguments(call) : undefined;
  const elements = args?.at(-2);
  const factory = bareValue(args?.at(-1));
  if (elements?.kind !== "JS_ARRAY_EXPRESSION" || !factory) return [];
  if (NOT_A_FACTORY.includes(factory.kind) || factory.text === "undefined")
    return [];
  return pairs({ elements: elementsOf(elements), params: [] });
}

/** Pairs each dependency string with its callback parameter, by position. */
export function pairs(
  def: Pick<ParsedDefine, "elements" | "params">,
): Dependency[] {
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

/**
 * Whether `declaration` is the `require` that a `define` with no dependency list passes
 * its factory first: `define((require, exports, module) => ...)`, named or not.
 */
export function isFactoryRequire(declaration: AnyJsAstNode): boolean {
  const factory = firstParameterOwner(declaration);
  const call = factory?.parent?.parent?.parent;
  if (!isDefineCall(call)) return false;
  const args = callArguments(call);
  return (
    args.length === 1 ||
    (args.length === 2 && stringValue(args[0]) !== undefined)
  );
}

/**
 * Whether `binding`, a `require`, is the one RequireJS gives the function around it: the
 * factory of a `define`, or the callback of a `require([...], callback)`.
 */
function isGivenRequire(binding: AnyJsAstNode): boolean {
  if (!isParameter(binding)) return false;
  if (isFactoryRequire(binding)) return true;
  const call = binding.ancestors().find(isAnyFunction)?.parent?.parent?.parent;
  if (call?.kind !== "JS_CALL_EXPRESSION") return false;
  const [deps, callback] = callArguments(call);
  const given =
    calledName(call) === "require"
      ? parseFactory(call, deps, callback)
      : parseDefine(call);
  return !!given?.params.some(
    (param, i) =>
      param?.text === binding.text &&
      stringValue(given.elements[i]) === "require",
  );
}

/**
 * The modules the file loads with a call of `require`, as a list or by one name. None in a
 * file that declares a `require` of its own anywhere, as with `define` (hasOwnDefine). It
 * reads the syntax alone, since `classify` has no semantic model: it knows RequireJS's
 * `require` by that name only, and takes the parameter of a factory that is not inline
 * (`define(factory)`) for the file's own. isModuleRequire (src/lib/require-calls.ts) asks the
 * model, and is not here because it loads the type definitions' data, which every rule that
 * asks what a file is would then load too.
 */
export const requiredModules = perFile((root): string[] => {
  const calls = root
    .descendants(CALL_NODES)
    .filter((call) => calledName(call) === "require");
  if (calls.length === 0 || declaresOwn(root, "require", isGivenRequire))
    return [];
  return calls.flatMap((call) => {
    const [given] = callArguments(call);
    return stringValue(given) ?? listedModules(call, given);
  });
});
