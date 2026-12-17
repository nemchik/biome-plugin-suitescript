// A function's first parameter: finding it, and finding the function a binding is the first parameter of.
import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { sameKindAndText } from "./bindings.ts";
import { descendants, isFunction } from "./script-side.ts";

/** A function's first parameter binding: an identifier or a destructuring pattern. */
export function firstParameter(fn: AnyJsAstNode): AnyJsAstNode | undefined {
  for (const child of fn.children()) {
    if (
      child.kind === "JS_IDENTIFIER_BINDING" &&
      fn.kind === "JS_ARROW_FUNCTION_EXPRESSION"
    )
      return child; // `event => ...`
    if (child.kind !== "JS_PARAMETERS") continue;
    for (const d of descendants(child))
      if (d.kind === "JS_FORMAL_PARAMETER")
        return d
          .children()
          .find(
            (c) =>
              c.kind === "JS_IDENTIFIER_BINDING" ||
              c.kind === "JS_OBJECT_BINDING_PATTERN",
          );
    return undefined;
  }
  return undefined;
}

/**
 * The function whose first parameter a binding is, or is destructured from
 * (`(event) => ...`, `function (event) {}`, `({ origin }) => ...`); else undefined.
 */
export function firstParameterOwner(
  binding: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  if (!binding) return undefined;
  const fn = binding.ancestors().find(isFunction);
  if (!fn) return undefined;
  const parameter = binding
    .ancestors()
    .find((a) => a.kind === "JS_FORMAL_PARAMETER" || sameKindAndText(a, fn));
  const isFirst =
    parameter && sameKindAndText(parameter, fn)
      ? sameKindAndText(binding.parent, fn) // `event => ...`
      : sameKindAndText(parameter?.parent?.children()[0], parameter);
  return isFirst ? fn : undefined;
}
