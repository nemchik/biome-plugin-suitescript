import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { logCall } from "../lib/log.ts";

// Oracle (N/log): in a client script attached to a form, "calls to any log
// function ... are ignored". It cannot tell whether a form is attached.
// ADR 0013: `error`, because an ignored log call is a silent no-op. Verified (2026.2,
// docs/verification/results/client-log-form-level.md): a 2.1 client script attached to
// a custom form's Custom Code logged nothing and did not throw, while the same code
// deployed at the record level logged every level. It is in no preset because it guesses (ADR 0005): Oracle says N/log
// works in a client script deployed at the record level, and the rule cannot tell
// a form-level deployment from a record-level one.
export const noClientLog = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const info = logCall(node, model);
    if (!info || classify(node).side !== "client") return;
    registerDiagnostic(
      node,
      "error",
      `log.${info.prop}() is ignored in client scripts attached to a form; use console.`,
    );
  },
});
