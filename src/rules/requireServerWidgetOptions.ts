import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { definedOptions } from "../lib/required-options.ts";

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
// same for addButton without `id` in create, view and edit (same page). The
// receiver cannot be typed, so a method of the same name on another object can
// misfire. Only an options object literal without a spread is checked.
// ADR 0013: `error`, the missing option throws.
export const requireServerWidgetOptions = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const method = calledMember(node);
    // Not a member every object has, such as `toString`.
    if (!method || !Object.hasOwn(REQUIRED, method)) return;
    const required = REQUIRED[method];
    const defined = definedOptions(node);
    if (!required || !defined) return;
    for (const name of required) {
      if (!defined.has(name)) {
        registerDiagnostic(
          node,
          "error",
          `${method}() needs the '${name}' option.`,
        );
      }
    }
  },
});
