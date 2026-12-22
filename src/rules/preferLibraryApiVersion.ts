import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { FILE_ROOTS, fileComments, findTag, rootItems } from "../lib/tags.ts";

// Tier 3, Oracle's "SuiteScript 2.1 JSDoc Tags" page: `@NApiVersion` is "Required for
// entry point scripts" and "Optional for custom modules": "For SuiteScript custom modules
// that are not entry point scripts, this tag is an optional declaration to specify the
// script version. This tag can be used to prevent compatibility issues if a script that
// references your custom module uses another SuiteScript version with language features or
// syntax that your custom module does not support." The same page: "Scripts that use
// SuiteScript 2.0 or 2.x will soon be removed in the NetSuite 2028.2 release."
//
// The maintainer's recorded choice (spec #192, user story 19; not a Tier 0 ADR): an
// opt-in rule, in no preset, that reports any file, custom modules included, without
// `@NApiVersion 2.1`, so a project can require the tag everywhere before 2028.2. It is
// opt-in because Oracle makes the tag optional on custom modules; it does not guess. It
// is `warn` (ADR 0013): a missing or 2.0 tag on a custom module does not break it under
// a 2.1 entry script (below), and `noOldApiVersion` reports the same 2.0 tag as `warn`. Verified at 2026.2 (spec #192, user
// story 18): under a 2.1 entry script, an untagged module and a module tagged 2.0 both run
// as 2.1, so a module's own tag does not pick the engine there
// (docs/verification/results/engine-untagged.md,
// docs/verification/results/engine-tagged-2-0.md); a 2.0 script record ran on Rhino (a
// hand check on the second page). Under a 2.0 entry script every module runs on Rhino
// whatever its tag, and a 2.1-tagged module with ES2015+ syntax fails to load
// (docs/verification/results/engine-module-under-2-0-entry.md); with "Execute SuiteScript
// 2.0 Server Scripts as 2.1" checked, 2.0 runs as 2.1
// (docs/verification/results/engine-20-to-21-switch.md). So a module's tag never picks
// its engine. That only informs the docs, not what this rule reports. Scope it to
// SuiteScript sources with Biome's `includes`. It overlaps `requireApiVersion`, `requireValidApiVersion` and
// `noOldApiVersion` on scripts by design. Tag names match without regard to case, as in `requireApiVersion`.
export const preferLibraryApiVersion = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const tag = findTag(fileComments(root), "NApiVersion");
    if (!tag) {
      registerDiagnostic(
        rootItems(root)[0] ?? root,
        "warning",
        "Missing @NApiVersion 2.1 tag: this project requires it on every file, custom modules included.",
      );
    } else if (!tag.value) {
      registerDiagnostic(
        tag.comment,
        "warning",
        "No @NApiVersion value provided; use @NApiVersion 2.1.",
      );
    } else if (tag.value !== "2.1") {
      registerDiagnostic(
        tag.comment,
        "warning",
        `@NApiVersion ${tag.value} is not 2.1; this project requires @NApiVersion 2.1 on every file.`,
      );
    }
  },
});
