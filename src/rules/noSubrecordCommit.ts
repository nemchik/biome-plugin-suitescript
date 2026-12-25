import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { modeOf, recordCall } from "../lib/record-mode.ts";

// Tier 1, Oracle's upgrade skill. references/breaking-changes.md, "13. Subrecord
// Scripting": "No cancel/commit; subrecords are managed through the parent record",
// "// cancel() and commit() have NO SS2.1 equivalents" and, under "Common Mistake",
// "Calling `.commit()` or `.save()` on a subrecord in SS2.1; these methods don't
// exist. Subrecords save automatically when the parent record is saved."
// references/object-mapping.json, nlobjSubrecord: `cancel()` and `commit()` map to
// "(no equivalent)"; references/unmapped-apis.md lists both as "removed".
// Tier 2, the type definitions agree: N/record's Record (which a subrecord is)
// declares `commitLine` and `cancelLine` but no `commit` or `cancel`.
// Verified (2026.2, docs/verification/results/suitescript-1-methods.md): a subrecord
// of a standard-mode record (`getSublistSubrecord`) has neither, and each call throws
// a TypeError; a subrecord of a dynamic-mode record (`getCurrentSublistSubrecord`)
// has both, and each returns null without an error. So the skill and the type
// definitions are right only for standard mode, and only that is reported: `error`,
// in `recommended` (ADR 0013).
// Verified on a contact's address (2026.2,
// docs/verification/results/address-subrecord-commit.md): one set in standard mode is
// saved with its record, as the message says. In dynamic mode the address is saved with
// or without `commit()`, once `commitLine` is called, so the call is not needed there but
// does no harm, and it is not reported. Other record types and subrecords are unverified.
// Detection: `.commit()` or `.cancel()` on a `getSubrecord` or `getSublistSubrecord`
// call, chained or through a never-reassigned variable, whose record an N/record
// `create`, `load`, `copy` or `transform` returns in standard mode (`isDynamic`
// missing or `false`), chained or through a never-reassigned variable. A record of
// unknown mode (an entry point's `newRecord`, a parameter) is left alone.
// `.save()` is left out: a subrecord is a Record, whose `save` exists.
const SUBRECORD = new Set(["getSubrecord", "getSublistSubrecord"]);

export const noSubrecordCommit = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [object, member] = callee.children();
    if (member?.text !== "commit" && member?.text !== "cancel") return;
    const subrecord = recordCall(object, model);
    if (subrecord?.kind !== "JS_CALL_EXPRESSION") return;
    const subCallee = subrecord.callee;
    if (subCallee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [parent, getter] = subCallee.children();
    if (!SUBRECORD.has(getter?.text ?? "")) return;
    if (modeOf(recordCall(parent, model), model) !== "standard") return;
    registerDiagnostic(
      node,
      "error",
      `A subrecord of a standard-mode record has no '${member.text}()' (it throws a TypeError); it is saved with its parent record, so remove the call.`,
    );
  },
});
