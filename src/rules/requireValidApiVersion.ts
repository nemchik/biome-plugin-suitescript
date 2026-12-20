import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { declaredServerType } from "../lib/script-side.ts";
import { FILE_ROOTS, fileComments, findTag, rootItems } from "../lib/tags.ts";

// The part of requireApiVersion that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/SKILL.md`), validation
// check #3: "Missing @NApiVersion | No `@NApiVersion` in JSDoc header | Critical".
// Tier 3, Oracle's "SuiteScript 2.1 JSDoc Tags" page: `@NApiVersion` is "Required for
// entry point scripts"; "Entry Point Script Validation Error Reference": INVALID_API_VERSION,
// "Valid values are: 2.0, 2.1, 2.x, and 2.X". Tier 4: acdvs and btonasse `api-version`
// ("Enforces valid `@NApiVersion` tag values"; it does not report a missing tag).
// Verified (2026.2):
// - an empty or invalid value is refused on File Cabinet upload, by `N/file` save and at
//   script record creation, in any file, libraries included
//   (docs/verification/results/apiversion-invalid-value.md,
//   library-load-tags-and-modules.md, unrunnable-entry-scripts.md); an invalid value in
//   any JSDoc block of a library, header or body, fails its upload and its load under
//   every entry script (apiversion-tag-in-library-body.md);
// - a server script with `@NScriptType` and no `@NApiVersion` is read as SuiteScript 1.0,
//   and its record throws `ReferenceError: "define" is not defined.` as the file loads
//   (missing-apiversion-tag.md).
// A script whose type is only implied by its entry points, a client script (not tested)
// and a second tag in the block stay with requireApiVersion. `1.0` is a valid value here:
// SDF reads it as SuiteScript 1.0, not INVALID_API_VERSION (C-034, verified), and
// noOldApiVersion reports it.
const VALID = new Set(["1.0", "2.0", "2.x", "2.1"]);

export const requireValidApiVersion = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const tag = findTag(fileComments(root), "NApiVersion");
    if (tag) {
      if (!tag.value) {
        registerDiagnostic(
          tag.comment,
          "error",
          "No @NApiVersion value provided, so NetSuite refuses the file; use @NApiVersion 2.1.",
        );
      } else if (!VALID.has(tag.value.toLowerCase())) {
        registerDiagnostic(
          tag.comment,
          "error",
          `Invalid @NApiVersion value '${tag.value}', so NetSuite refuses the file; use @NApiVersion 2.1.`,
        );
      }
      return;
    }
    if (!declaredServerType(root)) return;
    registerDiagnostic(
      rootItems(root)[0] ?? root,
      "error",
      "Missing @NApiVersion 2.1 tag: NetSuite reads this script as SuiteScript 1.0, and it fails as it loads.",
    );
  },
});
