import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { calledMember } from "./ast.ts";
import {
  objectMembers,
  optionsObject,
  propertyValue,
  stringValue,
} from "./options.ts";

/** The header name and value nodes of `x.setHeader({ name, value })` or `addHeader`. */
export function headerCall(call: JsCallExpression) {
  const method = calledMember(call);
  if (method !== "setHeader" && method !== "addHeader") return undefined;
  const options = optionsObject(call);
  const nameNode = options && propertyValue(options, "name");
  const name = stringValue(nameNode)?.toLowerCase();
  if (!options || !nameNode || !name) return undefined;
  return { name, nameNode, value: propertyValue(options, "value") };
}

/** Whether a member's own key says its name: not a spread, nor a key computed from anything but a string (`[NAME]`). */
function hasLiteralKey(member: AnyJsAstNode): boolean {
  if (member.kind === "JS_SPREAD") return false;
  const key = member.children()[0];
  return (
    key?.kind !== "JS_COMPUTED_MEMBER_NAME" ||
    key.children()[0]?.kind === "JS_STRING_LITERAL_EXPRESSION"
  );
}

/**
 * The members of the `headers` object literal in a request call's options
 * (`https.get({ headers })`) whose header name the source spells out.
 */
export function requestHeaders(
  call: JsCallExpression,
): readonly AnyJsAstNode[] {
  const options = optionsObject(call);
  const headers = options && propertyValue(options, "headers");
  return headers?.kind === "JS_OBJECT_EXPRESSION"
    ? objectMembers(headers).filter(hasLiteralKey)
    : [];
}
