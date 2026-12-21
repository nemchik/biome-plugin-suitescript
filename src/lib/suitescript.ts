// SuiteScript-wide helpers and constants: static strings, 1.0 API names, equality
// operators. Whether a node sits in a SuiteScript module is src/lib/classify.ts's.
import type { AnyJsAstNode } from "@biomejs/runtime/plugin";

/** Whether an expression is built only from string literals (and `+`). */
export function isStaticString(node: AnyJsAstNode | undefined): boolean {
  if (!node) return false;
  if (node.kind === "JS_STRING_LITERAL_EXPRESSION") return true;
  if (node.kind === "JS_TEMPLATE_EXPRESSION") return !node.text.includes("${");
  if (
    node.kind === "JS_BINARY_EXPRESSION" ||
    node.kind === "JS_PARENTHESIZED_EXPRESSION"
  )
    return node.children().every(isStaticString);
  return false;
}

/** A SuiteScript 1.0 API name: `nlapiLoadRecord`, `nlobjSearchResult`. */
export const V1_NAME = /^(nlapi|nlobj)[A-Z]/;

/** The equality and inequality operators, loose and strict. */
export const EQUALITY = new Set(["===", "!==", "==", "!="]);
