import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { definedOptions } from "../lib/required-options.ts";
import { tracedObject } from "../lib/traced-object.ts";

const LABELLED = ["id", "label"];
const REQUIRED: Record<string, string[]> = {
  addButton: ["id", "label"],
  addColumn: [...LABELLED, "type"],
  addCredentialField: [...LABELLED, "restrictToDomains", "restrictToScriptIds"],
  addField: [...LABELLED, "type"],
  addFieldGroup: LABELLED,
  addSecretKeyField: [...LABELLED, "restrictToScriptIds"],
  addSublist: [...LABELLED, "type"],
  addSubtab: LABELLED,
  addTab: LABELLED,
};

// Oracle (N/ui/serverWidget method pages): each add method lists the options it
// requires and throws SSS_MISSING_REQD_ARGUMENT without them. The type definitions
// (N/ui/serverWidget.d.ts) outrank the pages but make addButton's `id` and
// addSecretKeyField's `restrictToScriptIds` optional (C-003). A Suitelet probe
// (2026.2) shows both throw SSS_MISSING_REQD_ARGUMENT when left out, so the pages
// win: docs/verification/results/serverwidget-options.md. The probe built its
// form with createForm; a hand check on a user event's beforeLoad form threw the
// same for addButton without `id` in create, view and edit (same page). Only a call on
// N/ui/serverWidget itself or an object traced to it is checked (a form, an assistant, a list
// or a sublist, or the form of an entry point's context): an object that is not traced may
// have a method of the same name with other options (#384, ADR 0005). Only an options object
// literal without a spread or a computed key that hides an option is checked.
// ADR 0013: `error`, the missing option throws.
export const requireServerWidgetOptions = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const method = calledMember(node);
    // Not a member every object has, such as `toString`.
    if (!method || !Object.hasOwn(REQUIRED, method)) return;
    const required = REQUIRED[method];
    const defined = definedOptions(node);
    if (!required || !defined) return;
    const missing = required.filter((name) => !defined.has(name));
    // Traced last, since most calls have the options they need.
    if (missing.length === 0) return;
    const receiver = tracedObject(node.callee?.children()[0], model);
    if (!receiver?.startsWith("N/ui/serverWidget")) return;
    for (const name of missing) {
      registerDiagnostic(
        node,
        "error",
        `${method}() needs the '${name}' option.`,
      );
    }
  },
});
