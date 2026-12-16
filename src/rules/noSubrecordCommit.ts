import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { descendants, isFunction } from "../lib/script-side.ts";

// Tier 1, Oracle's upgrade skill. references/breaking-changes.md, "13. Subrecord
// Scripting": "No cancel/commit; subrecords are managed through the parent record",
// "// cancel() and commit() have NO SS2.1 equivalents" and, under "Common Mistake",
// "Calling `.commit()` or `.save()` on a subrecord in SS2.1; these methods don't
// exist. Subrecords save automatically when the parent record is saved."
// references/object-mapping.json, nlobjSubrecord: `cancel()` and `commit()` map to
// "(no equivalent)"; references/unmapped-apis.md lists both as "removed".
// SKILL.md's quick reference, row 14: "Subrecords | Manual commit/cancel |
// Auto-commit on parent save".
// Tier 2, the type definitions agree: N/record's Record (which a subrecord is)
// declares `commitLine` and `cancelLine` but no `commit` or `cancel`.
// Severity `error`, `recommended`: calling a method an object lacks throws a
// TypeError. Unverified: no probe has called them on a 2.1 subrecord; the claim
// rests on the skill and the type definitions, which do not contradict each other.
// `.save()` is left out: a subrecord is a Record, whose `save` exists.
// Detection: `.commit()` or `.cancel()` on a subrecord call (`getSubrecord`,
// `getSublistSubrecord`, `getCurrentSublistSubrecord`, and the 1.0
// `create`/`edit`/`view` forms), directly or through a variable it was assigned to.
const SUBRECORD_CALL =
  /^(?:nlapi)?(?:get|create|edit|view)(?:Current)?(?:Sublist|LineItem)?Subrecord$/i;

function unwrap(node: AnyJsAstNode | undefined): AnyJsAstNode | undefined {
  let current = node;
  while (current?.kind === "JS_PARENTHESIZED_EXPRESSION")
    current = current.children()[0];
  return current;
}

function isSubrecordCall(node: AnyJsAstNode | undefined): boolean {
  const call = unwrap(node);
  if (call?.kind !== "JS_CALL_EXPRESSION") return false;
  const callee = call.children()[0];
  const name =
    callee?.kind === "JS_STATIC_MEMBER_EXPRESSION"
      ? callee.children()[1]?.text
      : callee?.text;
  return !!name && SUBRECORD_CALL.test(name);
}

/** Whether `name`, read at `node`, is bound to a subrecord in the nearest scope that declares it. */
function isSubrecordVariable(node: AnyJsAstNode, name: string): boolean {
  const ancestors = node.ancestors();
  const scopes = [...ancestors.filter(isFunction), ancestors.at(-1)];
  for (const scope of scopes) {
    if (!scope) continue;
    let declared = false;
    const values: (AnyJsAstNode | undefined)[] = [];
    for (const d of descendants(scope)) {
      if (d.kind === "JS_VARIABLE_DECLARATOR") {
        const id = d.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING");
        if (id?.text !== name) continue;
        declared = true;
        const init = d
          .children()
          .find((c) => c.kind === "JS_INITIALIZER_CLAUSE");
        values.push(init?.children()[0]);
      } else if (d.kind === "JS_ASSIGNMENT_EXPRESSION") {
        const children = d.children();
        const target = children[0];
        if (target?.kind === "JS_IDENTIFIER_ASSIGNMENT" && target.text === name)
          values.push(children.at(-1));
      }
    }
    if (declared || scope === ancestors.at(-1))
      return values.some(isSubrecordCall);
  }
  return false;
}

export const noSubrecordCommit = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [object, member] = callee.children();
    if (!object || !member) return;
    if (member.text !== "commit" && member.text !== "cancel") return;
    const target = unwrap(object);
    const subrecord =
      isSubrecordCall(target) ||
      (target?.kind === "JS_IDENTIFIER_EXPRESSION" &&
        isSubrecordVariable(node, target.text));
    if (!subrecord) return;
    registerDiagnostic(
      node,
      "error",
      `A SuiteScript 2.1 subrecord has no '${member.text}()'; it is saved with its parent record, so remove the call.`,
    );
  },
});
