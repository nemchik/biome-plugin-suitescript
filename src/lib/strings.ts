// What makes a string at run time: literals, untagged templates and `+` concatenation.
import type { AnyJsAstNode, JsBinaryExpression } from "@biomejs/runtime/plugin";

/** An untagged template literal (`` `a${b}` ``); a tagged one is a function call. */
export const isUntaggedTemplate = (node: AnyJsAstNode | undefined): boolean =>
  node?.kind === "JS_TEMPLATE_EXPRESSION" &&
  node.text.trimStart().startsWith("`");

/** A string literal or an untagged template literal. */
export const isStringLiteral = (node: AnyJsAstNode | undefined): boolean =>
  node?.kind === "JS_STRING_LITERAL_EXPRESSION" || isUntaggedTemplate(node);

const LITERALS = new Set([
  "JS_STRING_LITERAL_EXPRESSION",
  "JS_NUMBER_LITERAL_EXPRESSION",
  "JS_BOOLEAN_LITERAL_EXPRESSION",
]);

/** A string literal, or an untagged template literal whose every `${}` holds a literal. */
export const isConstantString = (node: AnyJsAstNode | undefined): boolean =>
  node?.kind === "JS_STRING_LITERAL_EXPRESSION" ||
  (isUntaggedTemplate(node) &&
    templateHoles(node).every((hole) =>
      hole.children().some((c) => LITERALS.has(c.kind)),
    ));

/** A `+` expression, whatever its operands. */
export const isPlus = (
  node: AnyJsAstNode | undefined,
): node is JsBinaryExpression =>
  node?.kind === "JS_BINARY_EXPRESSION" &&
  (node as JsBinaryExpression).operatorToken === "+";

/** A `+` with a string or template literal on either side. */
export const isStringConcatenation = (
  node: AnyJsAstNode | undefined,
): boolean =>
  isPlus(node) && (isStringLiteral(node.left) || isStringLiteral(node.right));

/** The `${}` elements of a template literal. */
export function templateHoles(node: AnyJsAstNode | undefined): AnyJsAstNode[] {
  if (node?.kind !== "JS_TEMPLATE_EXPRESSION") return [];
  const list = node
    .children()
    .find((c) => c.kind === "JS_TEMPLATE_ELEMENT_LIST");
  return (list?.children() ?? []).filter(
    (c) => c.kind === "JS_TEMPLATE_ELEMENT",
  );
}

/**
 * Whether a value passes through `node` into the string it builds unchanged:
 * parentheses, or a `${}` of an untagged template (and the template itself).
 */
export function carriesValue(node: AnyJsAstNode): boolean {
  if (
    node.kind === "JS_PARENTHESIZED_EXPRESSION" ||
    node.kind === "JS_TEMPLATE_ELEMENT_LIST"
  )
    return true;
  if (node.kind === "JS_TEMPLATE_EXPRESSION") return isUntaggedTemplate(node);
  if (node.kind === "JS_TEMPLATE_ELEMENT")
    return isUntaggedTemplate(node.parent?.parent);
  return false;
}

const SIMPLE_ESCAPES: Record<string, string> = {
  "0": "\0",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "\t",
  v: "\v",
};

// An escaped line terminator is a line continuation: it adds nothing to the value.
const LINE_CONTINUATIONS = [
  "\r\n",
  "\n",
  "\r",
  String.fromCharCode(0x2028),
  String.fromCharCode(0x2029),
];

/** The value of a JavaScript string or template literal body, escapes resolved. */
export function decodeEscapes(body: string): string {
  return body.replace(
    /\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|\r\n|[\s\S])/g,
    (_, sequence: string, codePoint?: string, unit?: string, byte?: string) => {
      const hex = codePoint ?? unit ?? byte;
      if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
      if (LINE_CONTINUATIONS.includes(sequence)) return "";
      return SIMPLE_ESCAPES[sequence] ?? sequence;
    },
  );
}
