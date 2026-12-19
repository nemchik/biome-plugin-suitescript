import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { descendants } from "../lib/script-side.ts";

// Oracle (entry point script validation): "The script must include one, and only
// one, properly structured define statement. The script can't include multiple
// define statements." The same page says NetSuite rejects the upload with
// MULTIPLE_DEFINE_CALLS, but it does not (verified 2026.2: the File Cabinet, `N/file` and
// SDF accept a file with two `define` calls, NetSuite creates its script record, and it
// runs the first one: docs/verification/results/unrunnable-entry-scripts.md,
// library-load-define-shapes.md). The code runs, so this is `warn` (ADR 0013), and in
// `recommended` because Oracle states it as a requirement ("must").
export const noMultipleDefine = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(node) {
    const defines = [...descendants(node)].filter(
      (n) => n.kind === "JS_CALL_EXPRESSION" && n.callee?.text === "define",
    );
    for (const extra of defines.slice(1)) {
      registerDiagnostic(
        extra,
        "warning",
        "A script should call define() only once; NetSuite uses the first and ignores the rest.",
      );
    }
  },
});
