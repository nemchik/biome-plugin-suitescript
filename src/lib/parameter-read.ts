// What an expression reads from a function's parameter: `context.request.headers`, also
// through destructuring and through variables.
import type {
  AnyJsAstNode,
  Binding,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { initializerOf, unwrap } from "./bindings.ts";
import { stringValue, unquote } from "./options.ts";
import { firstParameterOwner } from "./parameters.ts";

/** The keys read, outermost first; undefined for one the source does not spell out (`o[key]`). */
export type KeyPath = readonly (string | undefined)[];

export interface PathRead {
  /** The keys read from `source`, or from the first parameter of `fn`. */
  path: KeyPath;
  /** The function whose first parameter the path starts from. */
  fn?: AnyJsAstNode;
  /** Where the path starts when that is no first parameter: the expression that gives the value. */
  source?: AnyJsAstNode;
  /** The variables and parameters the path goes through, and the path each holds. */
  through: { binding: Binding; path: KeyPath }[];
}

/** How many variables a value is followed through. */
const MAX_VARIABLES = 10;

/** Whether nothing assigns a variable again. A parameter's writes are never asked for. */
const isNeverAssignedAgain = (variable: Binding): boolean =>
  variable.allWrites().length === 0;

/** The keys a binding is destructured by (`{ request: { headers } }`), and the whole pattern, or the binding itself. */
function destructured(binding: AnyJsAstNode): {
  keys: string[];
  whole: AnyJsAstNode;
} {
  const keys: string[] = [];
  let whole = binding;
  for (;;) {
    const property = whole.parent;
    if (property?.kind === "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY")
      keys.unshift(whole.text);
    else if (property?.kind === "JS_OBJECT_BINDING_PATTERN_PROPERTY")
      keys.unshift(unquote(property.member?.text ?? ""));
    else return { keys, whole };
    const pattern = property.parent?.parent;
    if (!pattern) return { keys, whole };
    whole = pattern;
  }
}

/** The function `whole`, a name or a pattern, is the first parameter of. */
function functionOfFirst(whole: AnyJsAstNode): AnyJsAstNode | undefined {
  const kind = whole.parent?.kind;
  // Not a function's own name (`function f() {}`), nor an element of an array pattern.
  return kind === "JS_FORMAL_PARAMETER" ||
    kind === "JS_ARROW_FUNCTION_EXPRESSION"
    ? firstParameterOwner(whole)
    : undefined;
}

/** The binding an identifier, or the expression that is one, refers to. */
function bindingRead(
  node: AnyJsAstNode,
  model: SemanticModel,
): Binding | undefined {
  const reference =
    node.kind === "JS_IDENTIFIER_EXPRESSION" ? node.children()[0] : node;
  return reference?.kind === "JS_REFERENCE_IDENTIFIER"
    ? model.binding(reference)
    : undefined;
}

/**
 * The path `node` reads and where it starts: `event.origin`, `event["origin"]`, `{ origin }`
 * or `{ "origin": o }` destructured from the parameter or from a variable, and a copy of any
 * of them. `strip` takes off what stands around a value, parentheses by default, and
 * `isFollowed` says which variables are followed to their initializer, by default those
 * that are never assigned again. Undefined when the variables go round in a circle.
 */
export function pathRead(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
  {
    isFollowed = isNeverAssignedAgain,
    strip = unwrap,
  }: {
    isFollowed?: (variable: Binding) => boolean;
    strip?: typeof unwrap;
  } = {},
): PathRead | undefined {
  const path: (string | undefined)[] = [];
  const variables: { binding: Binding; after: number }[] = [];
  const read = (start: Pick<PathRead, "fn" | "source">): PathRead => ({
    ...start,
    path,
    through: variables.map(({ after, binding }) => ({
      binding,
      path: path.slice(0, path.length - after),
    })),
  });
  let current = strip(node);
  while (current && variables.length <= MAX_VARIABLES) {
    if (current.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      path.unshift(current.member?.text);
      current = strip(current.object);
      continue;
    }
    if (current.kind === "JS_COMPUTED_MEMBER_EXPRESSION") {
      path.unshift(stringValue(current.member));
      current = strip(current.object);
      continue;
    }
    const binding = bindingRead(current, model);
    if (!binding) return read({ source: current });
    const { keys, whole } = destructured(binding.syntax());
    const fn = functionOfFirst(whole);
    const value: AnyJsAstNode | undefined =
      !fn && isFollowed(binding) ? initializerOf(whole) : undefined;
    if (!fn && !value) return read({ source: current });
    variables.push({ after: path.length, binding });
    path.unshift(...keys);
    if (fn) return read({ fn });
    current = strip(value);
  }
  return undefined;
}

/**
 * The function whose first parameter `node` reads exactly `keys` from (`context.request`,
 * `"request"`); undefined when it reads anything else.
 */
export function readsFromParameter(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
  ...keys: string[]
): AnyJsAstNode | undefined {
  const read = pathRead(node, model);
  return read?.path.length === keys.length &&
    keys.every((key, i) => read.path[i] === key)
    ? read.fn
    : undefined;
}
