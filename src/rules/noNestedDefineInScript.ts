import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { extraDefines } from "../lib/extra-defines.ts";

// The part of noMultipleDefine that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 3, Oracle's "Entry Point Script Validation" (chapter_4527904430): "The script
// must include one, and only one, properly structured define statement. The script
// can't include multiple define statements." Verified (2026.2,
// docs/verification/results/compiled-entry-point-shapes.md, q3b): a Suitelet whose
// `define` factory returns `onRequest` and also runs `define([], () => ({ other: 1 }))`
// as a statement gets its script record, but every run fails with HTTP 500, "Mismatched
// anonymous define() module", before the entry point is called. The shape reported and
// what stays with noMultipleDefine are in src/lib/extra-defines.ts.
export const noNestedDefineInScript = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT", { semantic: true }),
  run(node, { model }) {
    for (const extra of extraDefines(node, model)) {
      if (!extra.unrunnable) continue;
      registerDiagnostic(
        extra.node,
        "error",
        'Move this define() out of the script\'s define() factory: NetSuite creates the script record, but every run fails with "Mismatched anonymous define() module".',
      );
    }
  },
});
