// Helpers for reading the arguments of a call, most often an options object literal.
import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";

/** A property key or string literal's text without its quotes. */
export function unquote(text: string): string {
  const start = isQuote(text[0]) ? 1 : 0;
  const end = text.length - (isQuote(text[text.length - 1]) ? 1 : 0);
  return text.slice(start, end);
}

// Not a regular expression, which Biome's plugin runtime takes long over: rules ask this of
// every key and string they read.
const isQuote = (character: string | undefined): boolean =>
  character === "'" || character === '"';

/** The key of an object member (`a`, `'a'` or `"a"`), without quotes. */
export function propertyKeyName(member: AnyJsAstNode): string | undefined {
  const key = member.children()[0]?.text;
  return key === undefined ? undefined : unquote(key);
}

/** The arguments of a call. */
export function callArguments(call: JsCallExpression): readonly AnyJsAstNode[] {
  return call.arguments?.children()[0]?.children() ?? [];
}

/** The members of an object literal (properties, methods and spreads). */
export function objectMembers(object: AnyJsAstNode): readonly AnyJsAstNode[] {
  return object.children()[0]?.children() ?? [];
}

/** The object literal passed as argument `index`, if it is one. */
export function optionsObject(
  call: JsCallExpression,
  index = 0,
): AnyJsAstNode | undefined {
  const argument = callArguments(call)[index];
  return argument?.kind === "JS_OBJECT_EXPRESSION" ? argument : undefined;
}

/** The value node of property `key` in an object literal. */
export function propertyValue(
  object: AnyJsAstNode,
  key: string,
): AnyJsAstNode | undefined {
  for (const member of objectMembers(object)) {
    if (member.kind !== "JS_PROPERTY_OBJECT_MEMBER") continue;
    if (propertyKeyName(member) === key) return member.children()[1];
  }
  return undefined;
}

/** Whether an object literal defines `key`. */
export const hasProperty = (object: AnyJsAstNode, key: string): boolean =>
  objectMembers(object).some((member) => propertyKeyName(member) === key);

/** Whether an object literal contains a spread, so its keys are not all known. */
export function hasSpread(object: AnyJsAstNode): boolean {
  return objectMembers(object).some((m) => m.kind === "JS_SPREAD");
}

/** Property names of an object literal; `opaque` when a spread or a computed key hides some. */
export function objectNames(object: AnyJsAstNode): {
  names: string[];
  opaque: boolean;
} {
  const members = objectMembers(object);
  const names: string[] = [];
  let opaque = false;
  for (const m of members) {
    if (
      m.kind === "JS_SPREAD" ||
      m.children()[0]?.kind === "JS_COMPUTED_MEMBER_NAME"
    ) {
      opaque = true;
    } else {
      const name = propertyKeyName(m);
      if (name) names.push(name);
    }
  }
  return { names, opaque };
}

/** The text of a string literal without its quotes, or undefined for anything else. */
export function stringValue(
  node: AnyJsAstNode | undefined,
): string | undefined {
  return node?.kind === "JS_STRING_LITERAL_EXPRESSION"
    ? unquote(node.text)
    : undefined;
}

/** The kinds of a literal an argument can be: string, number, boolean, null or array. */
export const LITERAL_ARGUMENT_KINDS = [
  "JS_STRING_LITERAL_EXPRESSION",
  "JS_NUMBER_LITERAL_EXPRESSION",
  "JS_BOOLEAN_LITERAL_EXPRESSION",
  "JS_NULL_LITERAL_EXPRESSION",
  "JS_ARRAY_EXPRESSION",
];
