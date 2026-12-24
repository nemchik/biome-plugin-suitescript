import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { unwrap } from "../lib/bindings.ts";
import { entryPointsOf } from "../lib/entry-point-lookup.ts";
import { defineRule } from "../lib/file.ts";
import { stringValue } from "../lib/options.ts";
import { readsFromParameter } from "../lib/parameter-read.ts";
import { EQUALITY } from "../lib/suitescript.ts";

const ENTRY_POINTS = new Set(["afterSubmit", "beforeLoad", "beforeSubmit"]);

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
// event execution contexts", so a string comparison works: `warn` (ADR 0013), and in
// `recommended` because it is a failed validation check (docs/rule-priority.md). Which string each member holds (lowercase, `'create'`) is
// not documented on that page and not verified, so the message names the member only when the
// literal's upper case is one.
// Reported: `context.type` (the first parameter of beforeLoad, beforeSubmit or afterSubmit,
// or a `type` destructured from it, also through a variable that is never assigned again)
// compared with a string literal by `==`, `===`, `!=` or
// `!==`, or used as a `switch` discriminant with string-literal cases, in a module that is
// a user event script: declared by `@NScriptType`, or inferred from the entry points when no
// tag is declared. Client `context.mode` has no enum and is not checked.
export const requireUserEventTypeEnum = defineRule({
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
      const left = unwrap(node.left);
      const right = unwrap(node.right);
      [literal, typeRead] =
        stringValue(right) !== undefined ? [right, left] : [left, right];
    }
    const value = stringValue(unwrap(literal));
    if (value === undefined || !literal) return;
    if (!readsEventType(typeRead, model)) return;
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

/**
 * Whether `node` reads the `type` of a user event entry point's context, in a file that
 * declares a valid `@NScriptType UserEventScript`, or declares no valid type and returns user
 * event entry points.
 */
function readsEventType(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean {
  const fn = readsFromParameter(node, model, "type");
  return (
    !!fn &&
    entryPointsOf(fn, model, (name) => ENTRY_POINTS.has(name)).some(
      ({ file }) => file.scriptTypes?.some((t) => t.name === "UserEventScript"),
    )
  );
}
