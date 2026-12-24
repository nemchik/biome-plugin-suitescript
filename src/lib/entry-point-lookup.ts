// Which entry points a function is, whatever its own name: the module can return it, export
// it or set it on `exports` under another one (`return { get: doGet }`). That NetSuite reads
// `exports` is verified for a scheduled script and a Suitelet, and `module.exports` for a
// Suitelet; for the other server script types it is inferred from that
// (docs/verification/results/unrunnable-entry-scripts.md, fourth and sixth rounds), and for
// client scripts it is unverified.
import type {
  AnyJsAstNode,
  Binding,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { fileRoot, functionName, isAnyFunction, isFunction } from "./ast.ts";
import { declarationOf, TYPE_ASSERTIONS } from "./bindings.ts";
import { type Classification, classify, findFirstDefine } from "./classify.ts";
import { isDefineCall, parseDefine, parseNamedDefine } from "./define.ts";
import { mayExportEntryPoints } from "./entry-points.ts";
import {
  isAtModuleLevel,
  isFactory,
  isFirstDefine,
} from "./module-functions.ts";
import { callArguments, stringValue, unquote } from "./options.ts";

/** An entry point a function is. */
export interface FoundEntryPoint {
  name: string;
  /** What the module is where the function gets the name: the function can be declared outside it. */
  file: Classification;
}

/** How many variables a function is followed through (`const get = doGet`). */
const MAX_COPIES = 5;

/** `value` with the parentheses and type assertions around it (`(doGet as Handler)`). */
function withWrappers(value: AnyJsAstNode): AnyJsAstNode {
  let current = value;
  while (
    current.parent?.kind === "JS_PARENTHESIZED_EXPRESSION" ||
    TYPE_ASSERTIONS.includes(current.parent?.kind ?? "")
  )
    current = current.parent as AnyJsAstNode;
  return current;
}

/** The declarator `value` initialises, not one whose type names it (`const x: typeof value`). */
function declaratorOf(value: AnyJsAstNode): AnyJsAstNode | undefined {
  const { parent } = value;
  return parent?.kind === "JS_INITIALIZER_CLAUSE" &&
    parent.parent?.kind === "JS_VARIABLE_DECLARATOR"
    ? parent.parent
    : undefined;
}

/** The name a declaration, or a function expression, gives itself. */
const identifierIn = (
  declaration: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined =>
  declaration?.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING");

/** The name a function declaration, or the variable a value initialises, is declared with. */
const nameOf = (value: AnyJsAstNode): AnyJsAstNode | undefined =>
  identifierIn(
    value.kind === "JS_FUNCTION_DECLARATION" ? value : declaratorOf(value),
  );

/** The variable `binding` declares, when nothing assigns it again. */
function neverAssigned(
  binding: AnyJsAstNode | undefined,
  model: SemanticModel,
): Binding | undefined {
  const variable =
    binding?.kind === "JS_IDENTIFIER_BINDING"
      ? model.asBinding(binding)
      : undefined;
  return variable?.allWrites().length === 0 ? variable : undefined;
}

/** What reads a variable that nothing assigns again: `x`, the member `{ x }`, `export { x as y }`. */
function readsOf(
  binding: AnyJsAstNode | undefined,
  model: SemanticModel,
): AnyJsAstNode[] {
  const reads = neverAssigned(binding, model)?.allReads() ?? [];
  return reads.flatMap((read) => read.syntax().parent ?? []);
}

/**
 * `held`, each assignment that passes it on (`o.get = o.post = held`), and each read of the
 * variable that holds it, also through copies of that variable.
 */
function placesOf(
  held: AnyJsAstNode,
  model: SemanticModel,
  copies = 0,
): AnyJsAstNode[] {
  const value = withWrappers(held);
  if (copies > MAX_COPIES) return [value];
  const { parent } = value;
  const isPassedOn =
    parent?.kind === "JS_ASSIGNMENT_EXPRESSION" && parent.operatorToken === "=";
  return [
    value,
    ...(isPassedOn ? placesOf(parent, model, copies) : []),
    ...readsOf(nameOf(value), model).flatMap((read) =>
      placesOf(read, model, copies + 1),
    ),
  ];
}

/** Whether `node` is the `exports` or `module.exports` that `define` provides. */
function isExports(node: AnyJsAstNode | undefined): boolean {
  if (node?.text !== "exports" && node?.text !== "module.exports") return false;
  const call = node.ancestors().find(isDefineCall);
  if (call) {
    const def = parseDefine(call);
    return !!def && isFirstDefine(call) && mayExportEntryPoints(def);
  }
  // In a factory given by name, which stands outside its `define`.
  if (!node.ancestors().some((a) => isFunction(a) && isFactory(a)))
    return false;
  const first = findFirstDefine(fileRoot(node));
  const def = first && parseNamedDefine(first);
  return !!def && mayExportEntryPoints(def);
}

/** Whether the module returns `value` or sets `module.exports` to it. */
function isModuleValue(value: AnyJsAstNode): boolean {
  const { parent } = withWrappers(value);
  switch (parent?.kind) {
    case "JS_ARROW_FUNCTION_EXPRESSION":
      return isFactory(parent);
    case "JS_RETURN_STATEMENT":
      return isFactory(parent.ancestors().find(isAnyFunction));
    case "JS_ASSIGNMENT_EXPRESSION":
      return isExports(parent.left);
    default:
      return false;
  }
}

/** What reads the variable `object` is, or the one a literal initialises. */
const readsOfObject = (
  object: AnyJsAstNode,
  model: SemanticModel,
): AnyJsAstNode[] =>
  readsOf(
    object.kind === "JS_IDENTIFIER_EXPRESSION"
      ? declarationOf(object, model)
      : nameOf(withWrappers(object)),
    model,
  );

/** Whether NetSuite reads the entry points from `object`, a literal or a variable. */
const isModuleObject = (object: AnyJsAstNode, model: SemanticModel): boolean =>
  isExports(object) ||
  isModuleValue(object) ||
  readsOfObject(object, model).some(isModuleValue);

/** Whether `value` initialises an exported variable (`export const get = doGet`). */
const isExportedValue = (value: AnyJsAstNode): boolean =>
  value.parent?.kind === "JS_INITIALIZER_CLAUSE" &&
  value.parent.parent?.parent?.parent?.parent?.kind ===
    "JS_VARIABLE_DECLARATION_CLAUSE";

/** The name the function at `place`, a function or a read of one, gets there, and the object it is set on. */
function nameAt(place: AnyJsAstNode): {
  name: string | undefined;
  object?: AnyJsAstNode | undefined;
} {
  const { parent } = place;
  switch (place.kind) {
    case "JS_EXPORT_NAMED_SPECIFIER":
      return { name: unquote(place.exportedName?.text ?? "") };
    case "JS_EXPORT_NAMED_SHORTHAND_SPECIFIER":
      return { name: place.text };
    case "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER":
      return { name: place.text, object: parent?.parent };
    case "JS_METHOD_OBJECT_MEMBER":
      return { name: functionName(place), object: parent?.parent };
  }
  const name = functionName(place);
  if (parent?.kind === "JS_PROPERTY_OBJECT_MEMBER")
    return { name, object: parent.parent?.parent };
  if (parent?.kind === "JS_ASSIGNMENT_EXPRESSION") {
    const [object, key] = parent.left?.children() ?? [];
    return { name: name ?? stringValue(key), object }; // `o["get"] = doGet`
  }
  return { name };
}

/** Whether NetSuite may read the function at `place` as `name`, which it gets there without an object. */
function isNamedForModule(
  place: AnyJsAstNode,
  name: string,
  file: Classification,
): boolean {
  if (isFunction(place)) return false; // its own name, which `entryPointsOf` judges
  // The name of a variable it is copied to counts only when the returned names cannot be
  // read (when they can, one of them says where the variable goes) and the module can
  // return the variable: not one inside another function, nor a parameter's default.
  if (
    place.parent?.kind === "JS_INITIALIZER_CLAUSE" &&
    !isExportedValue(place)
  ) {
    const declarator = declaratorOf(place);
    if (file.returnedNames || !declarator || !isAtModuleLevel(declarator))
      return false;
  }
  return file.mayBeEntryPoint(name);
}

/**
 * The entry points NetSuite may call `fn` as, each once, of those `isWanted` accepts: each
 * name the module returns it, exports it or sets it on `exports` as, then its own name. The
 * own name counts when `canUseOwnName` allows it, by default always: one that has the name
 * although the module does not return it is most often called by one it does return
 * (`onRequest` that calls its own `get` and `post`). Not followed: a function that reaches the
 * module's object through a call, another object, a class, a `?:`, a computed key
 * (`["get"]: doGet`), a getter (`Object.defineProperty(exports, "get", ...)`) or a variable
 * that is assigned again or after its declaration; an `exports` parameter with another name
 * (`define(["exports"], (e) => ...)`); a `define` inside a wrapper that gives it its factory
 * (UMD).
 */
export function entryPointsOf(
  fn: AnyJsAstNode,
  model: SemanticModel,
  isWanted: (name: string) => boolean,
  canUseOwnName: (name: string, file: Classification) => boolean = () => true,
): FoundEntryPoint[] {
  const found: FoundEntryPoint[] = [];
  const isStillWanted = (name: string | undefined): name is string =>
    !!name && isWanted(name) && !found.some((other) => other.name === name);
  for (const place of placesOf(fn, model)) {
    const { name, object } = nameAt(place);
    if (!isStillWanted(name)) continue;
    const file = classify(place);
    if (
      object
        ? isModuleObject(object, model)
        : isNamedForModule(place, name, file)
    )
      found.push({ file, name });
  }
  const own = functionName(fn);
  if (isStillWanted(own)) {
    const file = classify(fn);
    if (canUseOwnName(own, file)) found.push({ file, name: own });
  }
  return found;
}

/** Whether NetSuite may call `fn` as an entry point `isWanted` accepts (`entryPointsOf`). */
export const isEntryPoint = (
  fn: AnyJsAstNode,
  model: SemanticModel,
  isWanted: (name: string) => boolean,
): boolean => entryPointsOf(fn, model, isWanted).length > 0;

/** Whether the function at `place`, itself or a read of it, can get a second argument there. */
function canGetMoreAt(
  place: AnyJsAstNode,
  model: SemanticModel,
  depth = 0,
): boolean {
  const { parent } = place;
  if (place.kind === "TS_TYPEOF_TYPE") return false; // only names its type
  if (parent?.kind === "JS_EXPRESSION_STATEMENT") return false; // the end of `a = b = fn`
  if (parent?.kind === "JS_CALL_EXPRESSION") {
    const args = callArguments(parent);
    return args.length > 1 || args[0]?.kind === "JS_SPREAD";
  }
  // A copy: `placesOf` has its reads too, unless it is assigned again.
  if (parent?.kind === "JS_INITIALIZER_CLAUSE")
    return !neverAssigned(nameOf(place), model);
  const { name, object } = nameAt(place);
  if (!name) return true;
  if (!object) return false; // `export { fn as get }`
  // Any object may be the module's when the returned names cannot be read.
  if (!isModuleObject(object, model) && classify(place).returnedNames)
    return true;
  // The script can call it from there too: `exports.get(a, b)`.
  return readsOfObject(object, model).some(({ parent: member }) => {
    const isSameKey =
      (member?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
        member.member?.text === name) ||
      (member?.kind === "JS_COMPUTED_MEMBER_EXPRESSION" &&
        stringValue(member.member) === name);
    return (
      isSameKey &&
      depth < MAX_COPIES &&
      placesOf(member, model).some((p) => canGetMoreAt(p, model, depth + 1))
    );
  });
}

/**
 * Whether the script itself may give `fn` a second argument: anything uses it, by its name,
 * a copy or the module's object, other than to call it with one argument or to name it for
 * the module. An object the module does not return may be used in any way, and a callback
 * (`rows.map(fn)`) gets as many as its caller likes.
 */
export function mayGetSecondArgument(
  fn: AnyJsAstNode,
  model: SemanticModel,
): boolean {
  // `const get = function self(a, b) { self(a, 1); }`
  const self =
    fn.kind === "JS_FUNCTION_EXPRESSION" ? identifierIn(fn) : undefined;
  return [
    ...placesOf(fn, model),
    ...readsOf(self, model).flatMap((read) => placesOf(read, model)),
  ].some((place) => canGetMoreAt(place, model));
}
