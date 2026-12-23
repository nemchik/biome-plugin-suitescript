import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { calleeText } from "./ast.ts";
import {
  objectMembers,
  optionsObject,
  propertyValue,
  stringValue,
} from "./options.ts";

/** The header name and value nodes of `x.setHeader({ name, value })` or `addHeader`. */
export function headerCall(call: JsCallExpression) {
  if (!/\.(setHeader|addHeader)$/.test(calleeText(call))) return undefined;
  const options = optionsObject(call);
  const nameNode = options && propertyValue(options, "name");
  const name = stringValue(nameNode)?.toLowerCase();
  if (!options || !nameNode || !name) return undefined;
  return { name, nameNode, value: propertyValue(options, "value") };
}

/** The members of the `headers` object literal in a request call's options (`https.get({ headers })`). */
export function requestHeaders(
  call: JsCallExpression,
): readonly AnyJsAstNode[] {
  const options = optionsObject(call);
  const headers = options && propertyValue(options, "headers");
  return headers?.kind === "JS_OBJECT_EXPRESSION" ? objectMembers(headers) : [];
}
