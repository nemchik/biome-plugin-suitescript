// Which entry points a function is, whatever its own name: the module can return it, export
// it or set it on `exports` under another one (`return { get: doGet }`). That NetSuite reads
// `exports` is verified for a scheduled script and a Suitelet, and `module.exports` for a
// Suitelet; for the other server script types it is inferred from that
// (docs/verification/results/unrunnable-entry-scripts.md, fourth and sixth rounds), and for
// client scripts it is unverified.
import {
  type AnyJsAstNode,
  type Binding,
  nodeKinds,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { calleeText, functionName, isAnyFunction, isFunction } from "./ast.ts";
import {
  declarationOf,
  isTestedBy,
  sameKindAndText,
  TYPE_ASSERTIONS,
} from "./bindings.ts";
import { type Classification, classify, findFirstDefine } from "./classify.ts";
import { isDefineCall, parseDefine, parseNamedDefine } from "./define.ts";
import { mayExportEntryPoints } from "./entry-points.ts";
import { perFile } from "./file.ts";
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
  const first = findFirstDefine(node);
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

/** Whether `object`, which the function at `place` is set on, is or may be the module's. */
const mayBeModuleObject = (
  object: AnyJsAstNode,
  place: AnyJsAstNode,
  model: SemanticModel,
): boolean =>
  // Any object may be the module's when the returned names cannot be read.
  isModuleObject(object, model) || !classify(place).returnedNames;

/** What reads a variable, also one that is assigned again. */
const everyReadOf = (
  binding: Binding | undefined,
): (AnyJsAstNode | undefined)[] =>
  binding?.allReads().map((read) => read.syntax().parent) ?? [];

/** The `Object` functions that call nothing in an object they get, and give back their first argument. */
const GIVES_BACK =
  /^Object\.(assign|defineProperty|defineProperties|freeze|preventExtensions|seal)$/;

/**
 * What holds `value`, or its members, after a call of `Object` that gets it: the call, and what
 * `Object.assign` copies the members to. None for `Object.keys`; undefined for any other call.
 */
function holdersAfterCall(
  value: AnyJsAstNode,
  model: SemanticModel,
): (AnyJsAstNode | undefined)[] | undefined {
  const call = value.parent?.parent?.parent;
  if (
    value.parent?.kind !== "JS_CALL_ARGUMENT_LIST" ||
    call?.kind !== "JS_CALL_EXPRESSION"
  )
    return undefined;
  const callee = calleeText(call);
  if (callee === "Object.keys") return [];
  if (!GIVES_BACK.test(callee)) return undefined;
  const target = callArguments(call)[0];
  const declaration = declarationOf(target, model);
  return sameKindAndText(target, value) ||
    declaration?.kind !== "JS_IDENTIFIER_BINDING"
    ? [call]
    : [call, ...everyReadOf(model.asBinding(declaration))];
}

/** Statements and operators that only test or compare what they get. */
const TESTING_KINDS = [
  "JS_BINARY_EXPRESSION",
  "JS_IF_STATEMENT",
  "JS_IN_EXPRESSION",
  "JS_UNARY_EXPRESSION",
];

/** Whether a pattern that takes the member `name` out of an object lets it get a second argument. */
function canGetMoreFromPattern(
  pattern: AnyJsAstNode | undefined,
  name: string,
  model: SemanticModel,
  depth: number,
): boolean {
  if (pattern?.kind !== "JS_OBJECT_BINDING_PATTERN") return true;
  return pattern.properties.some((property) => {
    let key: string;
    let taken: AnyJsAstNode | undefined;
    if (property.kind === "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY") {
      taken = property.identifier;
      key = taken?.text ?? "";
    } else if (
      property.kind === "JS_OBJECT_BINDING_PATTERN_PROPERTY" &&
      property.member?.kind === "JS_LITERAL_MEMBER_NAME"
    ) {
      taken = property.pattern;
      key = unquote(property.member.text);
    } else return true; // the rest, or a computed key
    if (key !== name) return false;
    if (taken?.kind !== "JS_IDENTIFIER_BINDING") return true;
    return everyReadOf(model.asBinding(taken)).some((read) =>
      canGetMoreFrom(read, model, depth),
    );
  });
}

/** Whether the function that `held` gives, a read of it or a member that is it, can get a second argument. */
const canGetMoreFrom = (
  held: AnyJsAstNode | undefined,
  model: SemanticModel,
  depth: number,
): boolean =>
  !held ||
  (depth < MAX_COPIES &&
    placesOf(held, model).some((p) => canGetMoreAt(p, model, depth + 1)));

/**
 * Whether the script can give the member `name` of the object that `held` gives a second
 * argument. It can wherever the object goes that is not followed: to a function, into
 * another object.
 */
function canGetMoreThrough(
  held: AnyJsAstNode | undefined,
  name: string,
  model: SemanticModel,
  depth: number,
): boolean {
  if (!held || depth > MAX_COPIES) return true;
  if (held.kind === "TS_TYPEOF_TYPE") return false; // only names its type
  const value = withWrappers(held);
  const { parent } = value;
  if (TESTING_KINDS.includes(parent?.kind ?? "")) return false;
  const follow = (next: AnyJsAstNode | undefined): boolean =>
    canGetMoreThrough(next, name, model, depth + 1);
  switch (parent?.kind) {
    case "JS_STATIC_MEMBER_EXPRESSION":
      return (
        parent.member?.text === name && canGetMoreFrom(parent, model, depth)
      );
    case "JS_COMPUTED_MEMBER_EXPRESSION":
      return (
        (stringValue(parent.member) ?? name) === name &&
        canGetMoreFrom(parent, model, depth)
      );
    case "JS_STATIC_MEMBER_ASSIGNMENT":
    case "JS_COMPUTED_MEMBER_ASSIGNMENT":
    case "JS_EXPRESSION_STATEMENT":
    case "TS_EXPORT_ASSIGNMENT_CLAUSE": // `export = handlers`
      return false;
    case "JS_ARROW_FUNCTION_EXPRESSION":
    case "JS_RETURN_STATEMENT":
      return !isModuleValue(value);
    case "JS_CONDITIONAL_EXPRESSION":
    case "JS_LOGICAL_EXPRESSION":
      return !isTestedBy(value, parent) && follow(parent);
    case "JS_SPREAD":
      return (
        parent.parent?.kind !== "JS_OBJECT_MEMBER_LIST" ||
        follow(parent.parent.parent)
      );
    case "JS_ASSIGNMENT_EXPRESSION": {
      const { left } = parent;
      if (left?.kind === "JS_IDENTIFIER_ASSIGNMENT" && !isExports(left))
        return [parent, ...everyReadOf(model.binding(left))].some(follow);
      return !isExports(left) || follow(parent);
    }
    case "JS_INITIALIZER_CLAUSE": {
      const id = declaratorOf(value)?.children()[0];
      return id?.kind === "JS_IDENTIFIER_BINDING"
        ? everyReadOf(model.asBinding(id)).some(follow)
        : canGetMoreFromPattern(id, name, model, depth);
    }
  }
  return holdersAfterCall(value, model)?.some(follow) ?? true;
}

const THIS = nodeKinds("JS_THIS_EXPRESSION");
const EXPORTS_KINDS = nodeKinds(
  "JS_IDENTIFIER_EXPRESSION",
  "JS_STATIC_MEMBER_EXPRESSION",
);

const thisIn = perFile((root) => root.descendants(THIS));

/** Each read of the `exports` or `module.exports` that `define` provides. */
const exportsIn = perFile((root) =>
  root.descendants(EXPORTS_KINDS).filter(isExports),
);

/** `value`, or the outermost call it is an argument of (`withLog(function () {})`). */
function outermostCall(value: AnyJsAstNode): AnyJsAstNode {
  let current = withWrappers(value);
  while (current.parent?.kind === "JS_CALL_ARGUMENT_LIST")
    current = withWrappers(current.parent.parent?.parent ?? current.parent);
  return current;
}

/** The objects a function, also one that a wrapper gets, is set on. */
function objectsWith(
  fn: AnyJsAstNode,
  model: SemanticModel,
): { object: AnyJsAstNode; place: AnyJsAstNode }[] {
  if (!isFunction(fn)) {
    const isAccessor = /^JS_[GS]ETTER_OBJECT_MEMBER$/.test(fn.kind);
    const object = isAccessor ? fn.parent?.parent : undefined;
    return object ? [{ object, place: fn }] : [];
  }
  return placesOf(fn, model)
    .flatMap((place) => {
      const call = outermostCall(place);
      return [place, ...(call === place ? [] : placesOf(call, model))];
    })
    .flatMap((place) => {
      const { object } = nameAt(place);
      return object ? [{ object, place }] : [];
    });
}

/** Whether `self`, a `this`, is the module's object: it is in a function that is set on it. */
function isThisOfModule(self: AnyJsAstNode, model: SemanticModel): boolean {
  const owner = self
    .ancestors()
    .find((a) => isAnyFunction(a) && a.kind !== "JS_ARROW_FUNCTION_EXPRESSION");
  return (
    !!owner &&
    objectsWith(owner, model).some(({ object, place }) =>
      mayBeModuleObject(object, place, model),
    )
  );
}

/** Whether the function at `place`, itself or a read of it, can get a second argument there. */
function canGetMoreAt(
  place: AnyJsAstNode,
  model: SemanticModel,
  depth = 0,
): boolean {
  const { parent } = place;
  if (place.kind === "TS_TYPEOF_TYPE") return false; // only names its type
  if (parent?.kind === "JS_EXPRESSION_STATEMENT") return false; // the end of `a = b = fn`
  if (TESTING_KINDS.includes(parent?.kind ?? "")) return false;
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
  if (!mayBeModuleObject(object, place, model)) return true;
  // The script can call it from there too: `exports.get(a, b)`, `this.get(a, b)`.
  const declaration = declarationOf(object, model);
  const held =
    declaration?.kind === "JS_IDENTIFIER_BINDING"
      ? everyReadOf(model.asBinding(declaration))
      : [object];
  const canGetMore = (object: AnyJsAstNode | undefined): boolean =>
    canGetMoreThrough(object, name, model, depth);
  return (
    [...held, ...exportsIn(place)].some(canGetMore) ||
    // Whose `this` it is takes longer to say, and most only read another member.
    thisIn(place).some(
      (self) => canGetMore(self) && isThisOfModule(self, model),
    )
  );
}

/**
 * Whether the script only calls `fn` by its name, so that nothing can return it. One that
 * nothing reads is not: it may be exported, or a member of an object.
 */
export function isOnlyCalled(fn: AnyJsAstNode, model: SemanticModel): boolean {
  const reads = readsOf(nameOf(withWrappers(fn)), model);
  return (
    reads.length > 0 &&
    reads.every((read) => read.parent?.kind === "JS_CALL_EXPRESSION")
  );
}

/**
 * Whether the script itself may give `fn` a second argument: anything uses it, by its name,
 * a copy or the module's object, other than to call it with one argument or to name it for
 * the module. An object the module does not return may be used in any way, and a callback
 * (`rows.map(fn)`) gets as many as its caller likes. So does a function in the module's object
 * when that goes to another function (`wrap(handlers)`), whose code is not read.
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
