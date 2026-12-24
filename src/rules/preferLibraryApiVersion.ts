import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { classify } from "../lib/classify.ts";
import { isDefineCall } from "../lib/define.ts";
import { defineRule } from "../lib/file.ts";
import { FILE_ROOTS, fileComments, findTag, rootItems } from "../lib/tags.ts";

/**
 * Whether the file is SuiteScript: a `define()` statement at its top level, or an ES
 * module that imports or re-exports an `N/` module. A `define` behind a check (UMD)
 * marks code that also runs elsewhere, most often a third-party file.
 */
function isSuiteScript(root: AnyJsAstNode): boolean {
  return (
    classify(root).netSuiteEsModule ||
    rootItems(root).some(
      (item) =>
        item.kind === "JS_EXPRESSION_STATEMENT" &&
        isDefineCall(item.children()[0]),
    )
  );
}

// Tier 3, Oracle's "SuiteScript 2.1 JSDoc Tags" page: `@NApiVersion` is "Required for
// entry point scripts" and "Optional for custom modules": "For SuiteScript custom modules
// that are not entry point scripts, this tag is an optional declaration to specify the
// script version. This tag can be used to prevent compatibility issues if a script that
// references your custom module uses another SuiteScript version with language features or
// syntax that your custom module does not support."
//
// So a tag on a library is a preference: `warn` (ADR 0013), in `strict`, with its reason in
// docs/adr/0019-preference-rules-say-why-they-exist.md. Only a missing tag is
// reported: noOldApiVersion reports an old one, requireValidApiVersion an empty or invalid
// one, and requireApiVersion a script without one. Tag names match without regard to case.
//
// The tag does not pick the engine. Verified (2026.2): under a 2.1 entry script an untagged
// module and one tagged 2.0 both run as 2.1 (docs/verification/results/engine-untagged.md,
// engine-tagged-2-0.md). Under a 2.0 entry script every module runs on Rhino whatever its
// tag, and a 2.1-tagged module with ES2015+ syntax fails to load
// (engine-module-under-2-0-entry.md); with "Execute SuiteScript 2.0 Server Scripts as 2.1"
// checked, 2.0 runs as 2.1 (engine-20-to-21-switch.md).
export const preferLibraryApiVersion = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    if (findTag(fileComments(root), "NApiVersion")) return;
    if (!classify(root).library || !isSuiteScript(root)) return;
    registerDiagnostic(
      rootItems(root)[0] ?? root,
      "warning",
      "This library has no @NApiVersion tag; add @NApiVersion 2.1 to say which version it is written for.",
    );
  },
});
