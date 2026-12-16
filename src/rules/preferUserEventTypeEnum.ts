import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";
import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { unparenthesized } from "../lib/bindings.ts";
import { stringValue } from "../lib/options.ts";
import { functionName, inferredTypes, isFunction } from "../lib/script-side.ts";
import { fileComments, findTag } from "../lib/tags.ts";

const ENTRY_POINTS = new Set(["afterSubmit", "beforeLoad", "beforeSubmit"]);
const EQUALITY = new Set(["==", "===", "!=", "!=="]);

/** context.UserEventType members, from Oracle's enum page and the type definitions (SAVESUBMIT). */
const MEMBERS = new Set([
  "APPROVE",
  "CANCEL",
  "CHANGEPASSWORD",
  "COPY",
  "CREATE",
  "DELETE",
  "DROPSHIP",
  "EDIT",
  "EDITFORECAST",
  "EMAIL",
  "MARKCOMPLETE",
  "ORDERITEMS",
  "PACK",
  "PAYBILLS",
  "PRINT",
  "QUICKVIEW",
  "REASSIGN",
  "REJECT",
  "SAVESUBMIT",
  "SHIP",
  "SPECIALORDER",
  "TRANSFORM",
  "VIEW",
  "XEDIT",
]);

// Tier 1 (upgrade skill, SKILL.md): validation check #8, "String event type comparison:
// `type === 'create'` instead of `context.UserEventType.CREATE`", rated Medium ("code will work
// but is not idiomatic SS2.1"); the breaking changes quick reference: "Event types | Strings
// (`'create'`) | Enums (`UserEventType.CREATE`)". references/script-type-changes.md: "In SS2.1
// it's a string from `context.UserEventType` enum; use the enum for comparison". Oracle's
// documentation (Tier 3, context.UserEventType) says the enum "holds the string values for user
// event execution contexts", so a string comparison works: `warn` (ADR 0013), in `all` because
// the skill only recommends the enum. Which string each member holds (lowercase, `'create'`) is
// not documented on that page and not verified, so the message names the member only when the
// literal's upper case is one.
// Reported: `context.type` (the first parameter of beforeLoad, beforeSubmit or afterSubmit,
// or a `type` destructured from it) compared with a string literal by `==`, `===`, `!=` or
// `!==`, or used as a `switch` discriminant with string-literal cases, in a module that is
// a user event script: declared by `@NScriptType`, or inferred from the entry points when no
// tag is declared. Client `context.mode` has no enum and is not checked.
export const preferUserEventTypeEnum = defineRule({
  query: ast("JS_BINARY_EXPRESSION", "JS_CASE_CLAUSE", { semantic: true }),
  run(node, { model }) {
    let literal: AnyJsAstNode | undefined;
    let typeRead: AnyJsAstNode | undefined;
    if (node.kind === "JS_CASE_CLAUSE") {
      literal = node.test;
      const discriminant = node
        .ancestors()
        .find((a) => a.kind === "JS_SWITCH_STATEMENT");
      if (discriminant?.kind === "JS_SWITCH_STATEMENT")
        typeRead = discriminant.discriminant;
    } else {
      if (!EQUALITY.has(node.operatorToken ?? "")) return;
      const left = unparenthesized(node.left);
      const right = unparenthesized(node.right);
      [literal, typeRead] =
        stringValue(right) !== undefined ? [right, left] : [left, right];
    }
    const value = stringValue(unparenthesized(literal));
    if (value === undefined || !literal) return;
    const entryPoint = eventTypeEntryPoint(unparenthesized(typeRead), model);
    if (!entryPoint) return;
    if (!isUserEventScript(node)) return;
    const member = value.toUpperCase();
    const suggestion = MEMBERS.has(member)
      ? `context.UserEventType.${member}`
      : "a context.UserEventType member";
    registerDiagnostic(
      literal,
      "warning",
      `Compare the user event type with ${suggestion} instead of the string '${value}'.`,
    );
  },
});

/** Whether the file declares `@NScriptType UserEventScript`, or declares none and returns user event entry points. */
function isUserEventScript(node: AnyJsAstNode): boolean {
  const root = node.ancestors().at(-1) ?? node;
  const declared = findTag(fileComments(root), "NScriptType")?.value;
  if (declared) return declared.toLowerCase() === "usereventscript";
  return !!inferredTypes(node)?.some((t) => t.name === "UserEventScript");
}

/** The entry point name when `node` reads its context's `type`, else undefined. */
function eventTypeEntryPoint(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): string | undefined {
  let identifier: AnyJsAstNode | undefined;
  let destructured = false;
  if (node?.kind === "JS_STATIC_MEMBER_EXPRESSION") {
    if (node.member?.text !== "type") return undefined;
    identifier = unparenthesized(node.object);
  } else if (node?.kind === "JS_IDENTIFIER_EXPRESSION") {
    identifier = node;
    destructured = true;
  }
  const reference = identifier?.children()[0];
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  const binding = model.binding(reference)?.syntax();
  if (!binding) return undefined;
  let parameter: AnyJsAstNode | undefined = binding.parent;
  if (destructured) {
    if (!readsTypeKey(parameter)) return undefined;
    // property -> property list -> object pattern -> formal parameter
    parameter = parameter?.parent?.parent?.parent;
  }
  let fn: AnyJsAstNode | undefined;
  if (parameter && isFunction(parameter)) {
    fn = parameter; // `context => ...`
  } else if (parameter?.kind === "JS_FORMAL_PARAMETER") {
    const list = parameter.parent;
    if (list?.kind !== "JS_PARAMETER_LIST") return undefined;
    if (list.children()[0]?.text !== parameter.text) return undefined;
    fn = list.parent?.parent;
  }
  if (!fn || !isFunction(fn)) return undefined;
  const name = functionName(fn);
  return name && ENTRY_POINTS.has(name) ? name : undefined;
}

/** Whether a destructuring property binds the `type` key (`{ type }` or `{ type: t }`). */
function readsTypeKey(property: AnyJsAstNode | undefined): boolean {
  if (property?.kind === "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY")
    return property.identifier?.text === "type";
  if (property?.kind === "JS_OBJECT_BINDING_PATTERN_PROPERTY")
    return property.member?.text.replace(/^['"]|['"]$/g, "") === "type";
  return false;
}
