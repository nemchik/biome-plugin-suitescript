import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { hasProperty, logCall } from "../lib/log.ts";

// Tier 0: docs/adr/0002-options-are-separate-rules.md.
// Oracle's log.debug page marks `title` required, but a missing title only shows
// as 'Untitled'. ADR 0013: `warn`, in `all`, because it enforces only a logging
// style.
export const logRequireTitle = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const info = logCall(node, model);
    if (!info) return;
    const { firstArg, prop } = info;
    if (
      firstArg.kind === "JS_OBJECT_EXPRESSION" &&
      !hasProperty(firstArg, "title")
    ) {
      registerDiagnostic(
        node,
        "warning",
        `A log title is required with 'log.${prop}'.`,
      );
    }
  },
});
