import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { logCall } from "../lib/log.ts";
import { hasProperty } from "../lib/options.ts";

// Tier 0: docs/adr/0002-options-are-separate-rules.md.
// Oracle's help center marks log `details` optional on all four log method pages;
// asking for it does not contradict that, it is a preference from the ESLint log-args
// rules (Tier 4): `warn`, in `strict`, with its reason in
// docs/adr/0019-preference-rules-say-why-they-exist.md.
export const preferLogDetails = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const info = logCall(node, model);
    if (!info) return;
    const { firstArg, args, prop } = info;
    const isObject = firstArg.kind === "JS_OBJECT_EXPRESSION";
    if (
      (isObject && !hasProperty(firstArg, "details")) ||
      (!isObject && args.length === 1)
    ) {
      registerDiagnostic(
        node,
        "warning",
        `Pass details to 'log.${prop}', not only a title.`,
      );
    }
  },
});
