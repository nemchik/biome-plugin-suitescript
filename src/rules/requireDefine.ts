import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { requiresInsteadOfDefine } from "../lib/require-instead-of-define.ts";

// Tier 3, Oracle help, entry point script validation (section_4527901694): "The
// following script is invalid because it uses a require statement instead of a define
// statement. If you try to upload a script that includes a require statement, the system
// returns the error 'SuiteScript 2.0 entry point scripts must implement one script type
// function.'" Only a top-level require([...], callback) in a file with no
// define() is flagged: a require inside a function or a define() callback is not a
// require in place of define, and neither is one in an ES module source (top-level
// `import` or `export`), which is compiled into a define() (#257 review).
// Verified (2026.2, docs/verification/results/library-load-define-shapes.md): a library
// with only a top-level require loads as `undefined`, so a caller gets nothing.
// Split for `minimal` (#257): a script with `@NScriptType` is requireDefineInScript's,
// since NetSuite refuses its record. This rule keeps libraries and scripts with an
// implied type.
export const requireDefine = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(node) {
    for (const call of requiresInsteadOfDefine(node)) {
      if (call.unrunnable) continue;
      registerDiagnostic(
        call.node,
        "error",
        "Use define() instead of require(); NetSuite rejects an entry point script without a define call, and a library loads as undefined.",
      );
    }
  },
});
