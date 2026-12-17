import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { logCall } from "../lib/log.ts";
import { scriptSide } from "../lib/script-side.ts";

// Oracle (N/log): in a client script attached to a form, "calls to any log
// function ... are ignored". It cannot tell whether a form is attached.
// ADR 0013: `error`, because an ignored log call is a silent no-op (Oracle's claim;
// unverified). It is in no preset because it guesses (ADR 0005): Oracle says N/log
// works in a client script deployed at the record level, and the rule cannot tell
// a form-level deployment from a record-level one.
export const noClientLog = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const info = logCall(node, model);
    if (!info || scriptSide(node) !== "client") return;
    registerDiagnostic(
      node,
      "error",
      `log.${info.prop}() is ignored in client scripts attached to a form; use console.`,
    );
  },
});
