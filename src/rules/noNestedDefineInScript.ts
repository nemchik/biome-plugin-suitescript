import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { extraDefines } from "../lib/extra-defines.ts";

// The part of noMultipleDefine that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 3, Oracle's "Entry Point Script Validation" (chapter_4527904430): "The script
// must include one, and only one, properly structured define statement. The script
// can't include multiple define statements." Verified (2026.2,
// docs/verification/results/compiled-entry-point-shapes.md, q3b): a Suitelet whose
// `define` factory returns `onRequest` and also runs `define([], () => ({ other: 1 }))`
// as a statement gets its script record, but every run fails with HTTP 500, "Mismatched
// anonymous define() module", before the entry point is called. That is a failure while
// loading, so it counts for every server script type (ADR 0016). Client scripts, which
// load through another loader, and scripts with an implied type stay with
// noMultipleDefine, and so does every shape not tried: a library, a `define` inside a
// function or an `if`, a named `define`, and a `define` in an ES module source. A file
// whose first `define` returns no entry point of its type is refused at record creation
// instead, which requireEntryPoint reports (src/lib/extra-defines.ts).
export const noNestedDefineInScript = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(node) {
    for (const extra of extraDefines(node)) {
      if (!extra.unrunnable) continue;
      registerDiagnostic(
        extra.node,
        "error",
        'Move this define() out of the script\'s define() factory: NetSuite creates the script record, but every run fails with "Mismatched anonymous define() module".',
      );
    }
  },
});
