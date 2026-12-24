// SuiteScript-wide helpers and constants: static strings, 1.0 API names, equality
// operators. Whether a node sits in a SuiteScript module is src/lib/classify.ts's.
import type { AnyJsAstNode } from "@biomejs/runtime/plugin";

/** Whether an expression is built only from string literals (and `+`). */
export function isStaticString(node: AnyJsAstNode | undefined): boolean {
  if (!node) return false;
  const left = [node];
  for (let next = left.pop(); next; next = left.pop()) {
    if (
      next.kind === "JS_BINARY_EXPRESSION" ||
      next.kind === "JS_PARENTHESIZED_EXPRESSION"
    )
      left.push(...next.children());
    else if (
      next.kind !== "JS_STRING_LITERAL_EXPRESSION" &&
      (next.kind !== "JS_TEMPLATE_EXPRESSION" || next.text.includes("${"))
    )
      return false;
  }
  return true;
}

/** A SuiteScript 1.0 API name: `nlapiLoadRecord`, `nlobjSearchResult`. */
export const V1_NAME = /^(nlapi|nlobj)[A-Z]/;

/** The equality and inequality operators, loose and strict. */
export const EQUALITY = new Set(["===", "!==", "==", "!="]);
