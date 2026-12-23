// Which entry points a function is, whatever its own name: the module can return it, export
// it or set it on `exports` under another one (`return { get: doGet }`). That NetSuite reads
// `exports` and `module.exports` is verified for server scripts
// (docs/verification/results/unrunnable-entry-scripts.md, fourth and sixth rounds) and
// unverified for client scripts.
import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";
import { functionName, isFunction } from "./ast.ts";
import { declarationOf } from "./bindings.ts";
import { type Classification, classify } from "./classify.ts";
import { isDefineCall, parseDefine } from "./define.ts";
import { mayExportEntryPoints } from "./entry-points.ts";
import { isFactory, isFirstDefine } from "./module-functions.ts";
import { unquote } from "./options.ts";

/** An entry point a function is. */
export interface FoundEntryPoint {
  name: string;
  /** What the module is where the function gets the name: the function can be declared outside it. */
  file: Classification;
}

/** How many variables a function is followed through (`const get = doGet`). */
const MAX_COPIES = 5;

/** The name a function declaration, or the variable a value initialises, is declared with. */
function nameOf(value: AnyJsAstNode): AnyJsAstNode | undefined {
  const declaration =
    value.kind === "JS_FUNCTION_DECLARATION" ? value : value.parent?.parent;
  return declaration === value || declaration?.kind === "JS_VARIABLE_DECLARATOR"
    ? declaration.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING")
    : undefined;
}

/** What reads a variable that nothing assigns again: `x`, the member `{ x }`, `export { x as y }`. */
function readsOf(
  binding: AnyJsAstNode | undefined,
  model: SemanticModel,
): AnyJsAstNode[] {
  const variable =
    binding?.kind === "JS_IDENTIFIER_BINDING"
      ? model.asBinding(binding)
      : undefined;
  if (!variable || variable.allWrites().length > 0) return [];
  return variable.allReads().flatMap((read) => read.syntax().parent ?? []);
}

/** `value` and each read of the variable that holds it, also through copies of that variable. */
function placesOf(
  value: AnyJsAstNode,
  model: SemanticModel,
  copies = 0,
): AnyJsAstNode[] {
  if (copies > MAX_COPIES) return [value];
  return [
    value,
    ...readsOf(nameOf(value), model).flatMap((read) =>
      placesOf(read, model, copies + 1),
    ),
  ];
}

/** Whether `node` is the `exports` or `module.exports` that `define` provides. */
function isExports(node: AnyJsAstNode | undefined): boolean {
  if (node?.text !== "exports" && node?.text !== "module.exports") return false;
  const call = node.ancestors().find(isDefineCall);
  const def = call && parseDefine(call);
  return !!def && isFirstDefine(call) && mayExportEntryPoints(def);
}

/** Whether the module returns `value` or sets `module.exports` to it. */
function isGiven(value: AnyJsAstNode): boolean {
  const { parent } = value;
  switch (parent?.kind) {
    case "JS_PARENTHESIZED_EXPRESSION":
      return isGiven(parent);
    case "JS_ARROW_FUNCTION_EXPRESSION":
      return isFactory(parent);
    case "JS_RETURN_STATEMENT":
      return isFactory(parent.ancestors().find(isFunction));
    case "JS_ASSIGNMENT_EXPRESSION":
      return isExports(parent.left);
    default:
      return false;
  }
}

/** Whether NetSuite reads the entry points from `object`, a literal or a variable. */
function isModuleObject(object: AnyJsAstNode, model: SemanticModel): boolean {
  if (isExports(object) || isGiven(object)) return true;
  const variable =
    object.kind === "JS_IDENTIFIER_EXPRESSION"
      ? declarationOf(object, model)
      : nameOf(object);
  return readsOf(variable, model).some(isGiven);
}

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
  if (parent?.kind === "JS_ASSIGNMENT_EXPRESSION")
    return { name, object: parent.left?.children()[0] };
  return { name };
}

/** Whether NetSuite may read the function at `place` as `name`, which it gets there without an object. */
function isNamedForModule(
  place: AnyJsAstNode,
  name: string,
  file: Classification,
): boolean {
  if (isFunction(place)) return false; // its own name, which `isOwnName` judges
  // The name of a variable it is copied to counts only when the returned names cannot be
  // read: when they can, one of them says where the variable goes.
  const isCopy = place.parent?.kind === "JS_INITIALIZER_CLAUSE";
  if (isCopy && !isExportedValue(place) && file.returnedNames) return false;
  return file.mayBeEntryPoint(name);
}

/**
 * The entry points NetSuite may call `fn` as, each once, of those `isWanted` accepts: its own
 * name when `isOwnName` says so, then each name the module returns it, exports it or sets it
 * on `exports` as. A function that reaches the module's object any other way (through a call,
 * another object, a class or a variable that is assigned again) is not followed, nor is one
 * set on the `exports` of a factory given by name.
 */
export function entryPointsOf(
  fn: AnyJsAstNode,
  model: SemanticModel,
  isWanted: (name: string) => boolean,
  isOwnName: (name: string, file: Classification) => boolean = () => true,
): FoundEntryPoint[] {
  const found: FoundEntryPoint[] = [];
  const isNew = (name: string | undefined): name is string =>
    !!name && isWanted(name) && !found.some((other) => other.name === name);
  const own = functionName(fn);
  if (isNew(own)) {
    const file = classify(fn);
    if (isOwnName(own, file)) found.push({ file, name: own });
  }
  for (const place of placesOf(fn, model)) {
    const { name, object } = nameAt(place);
    if (!isNew(name)) continue;
    const file = classify(place);
    if (
      object
        ? isModuleObject(object, model)
        : isNamedForModule(place, name, file)
    )
      found.push({ file, name });
  }
  return found;
}
