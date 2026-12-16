// Helpers over Biome's semantic model: what a variable was declared with.
import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";

/**
 * Whether `expression` is a call whose callee matches `callee`, or a variable declared
 * with such a call as its initializer and never assigned again (so its value is that call's).
 */
export function isCallOrBoundCall(
  expression: AnyJsAstNode | undefined,
  callee: RegExp,
  model: SemanticModel,
): boolean {
  const node = unparenthesized(expression);
  if (!node) return false;
  if (node.kind === "JS_CALL_EXPRESSION")
    return callee.test(node.callee?.text ?? "");
  if (node.kind !== "JS_IDENTIFIER_EXPRESSION") return false;
  const initializer = boundInitializer(node, model);
  return (
    initializer?.kind === "JS_CALL_EXPRESSION" &&
    callee.test(initializer.callee?.text ?? "")
  );
}

/** The initializer of the variable an identifier expression reads, if it is never reassigned. */
function boundInitializer(
  identifier: AnyJsAstNode,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  const reference = identifier.children()[0];
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  const binding = model.binding(reference);
  if (!binding || binding.allWrites().length > 0) return undefined;
  const declarator = binding.syntax().parent;
  if (declarator?.kind !== "JS_VARIABLE_DECLARATOR") return undefined;
  return unparenthesized(declarator.initializer?.expression);
}

/** The initializer of the same-file `const` an identifier expression reads. */
export function constInitializer(
  identifier: AnyJsAstNode,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  const reference = identifier.children()[0];
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  const declarator = model.binding(reference)?.syntax().parent;
  if (declarator?.kind !== "JS_VARIABLE_DECLARATOR") return undefined;
  const declaration = declarator.parent?.parent;
  if (
    declaration?.kind !== "JS_VARIABLE_DECLARATION" ||
    declaration.kindToken?.trim() !== "const"
  )
    return undefined;
  return unparenthesized(declarator.initializer?.expression);
}

/** The expression inside any number of parentheses. */
export function unparenthesized(
  node: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  let current = node;
  while (current?.kind === "JS_PARENTHESIZED_EXPRESSION") {
    current = current.children()[0];
  }
  return current;
}
