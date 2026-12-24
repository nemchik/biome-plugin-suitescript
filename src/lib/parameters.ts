// A function's parameters by position, whether a binding is one, and the function a binding is
// the first parameter of.
import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { isAnyFunction, isFunction } from "./ast.ts";
import { sameKindAndText } from "./bindings.ts";

/**
 * A function's parameters, one per argument: each a formal or rest parameter, or the
 * binding itself in `event => ...`. A TypeScript `this` parameter only states a type and
 * takes no argument, so it is left out.
 */
export function parametersOf(fn: AnyJsAstNode): AnyJsAstNode[] {
  const children = fn.children();
  const list = children.find((c) => c.kind === "JS_PARAMETERS")?.children()[0];
  if (list)
    return list.children().filter((p) => p.kind !== "TS_THIS_PARAMETER");
  return fn.kind === "JS_ARROW_FUNCTION_EXPRESSION"
    ? children.filter((c) => c.kind === "JS_IDENTIFIER_BINDING")
    : [];
}

/**
 * Whether a declared name is itself a parameter of the function around it: not a name
 * destructured from one, nor a local of the function, which can have a parameter's name.
 */
export const isParameter = (binding: AnyJsAstNode): boolean =>
  binding.parent?.kind === "JS_FORMAL_PARAMETER" ||
  binding.parent?.kind === "JS_REST_PARAMETER" ||
  binding.parent?.kind === "JS_ARROW_FUNCTION_EXPRESSION"; // `event => ...`

/** A function's first parameter binding: an identifier or a destructuring pattern. */
export function firstParameter(fn: AnyJsAstNode): AnyJsAstNode | undefined {
  const first = parametersOf(fn)[0];
  if (first?.kind === "JS_IDENTIFIER_BINDING") return first; // `event => ...`
  if (first?.kind !== "JS_FORMAL_PARAMETER") return undefined;
  return first
    .children()
    .find(
      (c) =>
        c.kind === "JS_IDENTIFIER_BINDING" ||
        c.kind === "JS_OBJECT_BINDING_PATTERN",
    );
}

/**
 * The function whose first parameter a binding is, or is destructured from
 * (`(event) => ...`, `function (event) {}`, `({ origin }) => ...`); else undefined, as for
 * a class member's, which is no entry point and no callback.
 */
export function firstParameterOwner(
  binding: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  if (!binding) return undefined;
  const fn = binding.ancestors().find(isAnyFunction);
  if (!fn || !isFunction(fn)) return undefined;
  const parameter = binding
    .ancestors()
    .find((a) => a.kind === "JS_FORMAL_PARAMETER" || sameKindAndText(a, fn));
  const isFirst =
    parameter && sameKindAndText(parameter, fn)
      ? sameKindAndText(binding.parent, fn) // `event => ...`
      : sameKindAndText(parametersOf(fn)[0], parameter);
  return isFirst ? fn : undefined;
}
