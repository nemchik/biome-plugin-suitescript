import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { unwrap } from "../lib/bindings.ts";
import { defineRule } from "../lib/file.ts";
import { logCall } from "../lib/log.ts";
import { objectMembers, propertyKeyName, stringValue } from "../lib/options.ts";

/** Whether a value is written as nothing: `""`, an empty template, `null` or `undefined`. */
function isBlank(value: AnyJsAstNode | undefined): boolean {
  const node = unwrap(value);
  return (
    stringValue(node) === "" ||
    ["``", "null", "undefined"].includes(node?.text ?? "")
  );
}

/** The last member that sets `title` or may set it (a spread, a computed key). */
const titleMember = (options: AnyJsAstNode): AnyJsAstNode | undefined =>
  objectMembers(options).findLast(
    (m) =>
      m.kind === "JS_SPREAD" ||
      m.children()[0]?.kind === "JS_COMPUTED_MEMBER_NAME" ||
      propertyKeyName(m) === "title",
  );

// Tier 0: docs/adr/0002-options-are-separate-rules.md.
// Oracle's log.debug page marks `title` required, and says the entry shows 'Untitled'
// when it is `null`, an empty string or left out. Verified for all four methods in a Suitelet
// and `log.audit` in a RESTlet (C-050, docs/verification/results/log-blank-title.md,
// docs/verification/results/log-title-length.md): an empty, `null` or `undefined` title is
// stored as "Untitled" and the details are kept, in both call forms, but with no `title` key
// the options object is stored as JSON in the title and the details are empty, or are the
// second argument when there is one. Other script types are assumed to do the same
// (unverified). ADR 0013: `warn`, because the call works. In `recommended`,
// because Oracle marks the title required (docs/rule-priority.md).
// Only a title written as blank is reported, not a variable that may hold nothing.
export const requireLogTitle = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const info = logCall(node, model);
    if (!info) return;
    const { args, firstArg, prop } = info;
    let title: AnyJsAstNode | undefined = firstArg;
    if (firstArg.kind === "JS_OBJECT_EXPRESSION") {
      const member = titleMember(firstArg);
      if (!member) {
        const details = args.length > 1 ? "" : " and the details end up empty";
        registerDiagnostic(
          node,
          "warning",
          `A log title is required with 'log.${prop}': without one, the options object becomes the title${details}.`,
        );
        return;
      }
      if (member.kind !== "JS_PROPERTY_OBJECT_MEMBER") return;
      if (propertyKeyName(member) !== "title") return;
      title = member.children()[1];
    }
    if (isBlank(title)) {
      registerDiagnostic(
        node,
        "warning",
        `A log title is required with 'log.${prop}': an empty, null or undefined one is stored as "Untitled".`,
      );
    }
  },
});
