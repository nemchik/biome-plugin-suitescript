import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { moduleOfReceiver, typingsOf } from "../lib/module-calls.ts";

// A member the type definitions (Tier 2) do not list for a module enum
// (`record.Type.CUSTOMR`) evaluates to undefined, which then fails a required
// option at runtime. The enum's module is resolved from the define() or import
// binding of the receiver. A member that exists at runtime but that the type
// definitions omit is added by an enum-member gap in scripts/typings-gaps.ts
// (crypto.HashAlg.MD5 and SHA1, C-008; nine record.Type members, verified in
// docs/verification/results/record-type-members.md, which also shows that
// record.Type.SCRIPT, reported here, is undefined at runtime; and the members of
// error.Type, i18n.Country, query.SortLocale, query.Type and runtime.ContextType that
// docs/verification/results/module-enum-entries.md shows exist).
// ADR 0013: `warn`, in `strict`, until verified: the type definitions can lag a
// release, so a valid member may be reported. The members of query.Type also depend
// on the role, so no one account's list of them is complete.
export const noInvalidEnumMember = defineRule({
  query: ast("JS_STATIC_MEMBER_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const [object, member] = node.children();
    if (object?.kind !== "JS_STATIC_MEMBER_EXPRESSION" || !member) return;
    const [receiver, enumName] = object.children();
    if (!receiver || !enumName) return;
    const enums = typingsOf(moduleOfReceiver(receiver, model))?.enums;
    const members =
      enums && Object.hasOwn(enums, enumName.text)
        ? enums[enumName.text]
        : undefined;
    if (members && !members.includes(member.text)) {
      registerDiagnostic(
        member,
        "warning",
        `${member.text} is not a member of ${receiver.text}.${enumName.text}.`,
      );
    }
  },
});
