import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { classify } from "../lib/classify.ts";
import { defineCalls } from "../lib/define.ts";
import { defineRule } from "../lib/file.ts";
import { FILE_ROOTS, fileComments, findTag, rootItems } from "../lib/tags.ts";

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
// Only a SuiteScript file (src/lib/classify.ts) that is a module is reported: it calls
// `define`, or is an ES module. One that only calls `require` defines no module, so it is no
// library: a top-level `require([...])` in place of `define` is requireDefine's.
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
    const { esScript, isSuiteScript, library } = classify(root);
    if (!library || !isSuiteScript) return;
    if (!esScript && defineCalls(root).length === 0) return;
    registerDiagnostic(
      rootItems(root)[0] ?? root,
      "warning",
      "This library has no @NApiVersion tag; add @NApiVersion 2.1 to say which version it is written for.",
    );
  },
});
