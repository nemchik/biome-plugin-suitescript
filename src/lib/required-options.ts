import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import {
  objectMembers,
  optionsObject,
  propertyKeyName,
  stringValue,
} from "./options.ts";
import { decodeEscapes, isUntaggedTemplate, templateHoles } from "./strings.ts";

/**
 * The name of a property, or undefined when a spread or a computed key hides it. A computed
 * key that is one string (`["type"]`, or a template literal without `${}`) is its name.
 */
function definedName(member: AnyJsAstNode): string | undefined {
  if (member.kind === "JS_SPREAD") return undefined;
  const key = member.children()[0];
  if (key?.kind !== "JS_COMPUTED_MEMBER_NAME") return propertyKeyName(member);
  const value = key.children()[0];
  const text =
    value && isUntaggedTemplate(value) && templateHoles(value).length === 0
      ? value.text.slice(1, -1)
      : stringValue(value);
  return text === undefined ? undefined : decodeEscapes(text);
}

/**
 * Names of the properties an object literal defines, or undefined if a spread or a computed key
 * hides some. `objectNames` reads entry points, and takes every computed key as hidden.
 */
export function definedNames(object: AnyJsAstNode): Set<string> | undefined {
  const names = new Set<string>();
  for (const member of objectMembers(object)) {
    const name = definedName(member);
    if (name === undefined) return undefined;
    names.add(name);
  }
  return names;
}

/** Names of the properties a call's options object literal defines, as `definedNames` reads them. */
export function definedOptions(
  call: JsCallExpression,
): Set<string> | undefined {
  const options = optionsObject(call);
  return options && definedNames(options);
}
