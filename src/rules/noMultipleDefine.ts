import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { extraDefines } from "../lib/extra-defines.ts";

// Oracle (entry point script validation): "The script must include one, and only
// one, properly structured define statement. The script can't include multiple
// define statements." The same page says NetSuite rejects the upload with
// MULTIPLE_DEFINE_CALLS, but it does not (verified 2026.2: the File Cabinet, `N/file` and
// SDF accept a file with two `define` calls, NetSuite creates its script record, and it
// runs the first one: docs/verification/results/unrunnable-entry-scripts.md,
// library-load-define-shapes.md). The file runs, so this is not in `minimal` (ADR 0016),
// but NetSuite ignores what the second `define` returns, which ADR 0013 counts as
// silently doing nothing, so it is `error` in `recommended` (maintainer decision, #257
// review). Whether the second `define`'s callback runs was not tested.
// An anonymous `define` written directly in the factory of a server script's first
// `define` makes every run fail (compiled-entry-point-shapes.md, q3b):
// noNestedDefineInScript reports it, for `minimal`, and this rule the rest
// (src/lib/extra-defines.ts).
export const noMultipleDefine = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(node) {
    for (const extra of extraDefines(node)) {
      if (extra.unrunnable) continue;
      registerDiagnostic(
        extra.node,
        "error",
        "A module can call define() only once: NetSuite uses what the first returns and silently ignores what the rest return.",
      );
    }
  },
});
