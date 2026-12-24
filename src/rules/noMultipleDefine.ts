import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { extraDefines } from "../lib/extra-defines.ts";
import { defineRule } from "../lib/file.ts";

// Oracle (entry point script validation): "The script must include one, and only
// one, properly structured define statement. The script can't include multiple
// define statements." The same page says NetSuite rejects the upload with
// MULTIPLE_DEFINE_CALLS, but it does not (verified 2026.2: the File Cabinet, `N/file` and
// SDF accept a file with two `define` calls, NetSuite creates its script record, and it
// runs the first one: docs/verification/results/unrunnable-entry-scripts.md,
// library-load-define-shapes.md). That covers two top-level `define` calls: the file
// runs, so they are not in `minimal` (ADR 0016), but NetSuite ignores what the second
// returns, which ADR 0013 counts as silently doing nothing, so this is `error` in
// `recommended` (maintainer decision, #257 review). Whether the second `define`'s
// callback runs was not tested. A `define([], ...)` nested in a factory that returns the
// entry point makes every run fail (compiled-entry-point-shapes.md, q3b):
// noNestedDefineInScript reports that shape, for `minimal`, and this rule every other
// later `define` (src/lib/extra-defines.ts). Neither rule reports a
// file that declares or imports a `define` of its own (hasOwnDefine, src/lib/define.ts).
export const noMultipleDefine = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(node) {
    for (const extra of extraDefines(node)) {
      if (extra.unrunnable) continue;
      registerDiagnostic(
        extra.node,
        "error",
        "A module can call define() only once: NetSuite uses what the first returns and ignores what the rest return, and a nested one can make every run fail.",
      );
    }
  },
});
