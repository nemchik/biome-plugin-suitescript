import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { apiVersionFindings } from "../lib/api-version-tag.ts";
import { defineRule } from "../lib/file.ts";
import { FILE_ROOTS } from "../lib/tags.ts";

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
// noOldApiVersion reports it. The split is decided once, in src/lib/api-version-tag.ts.
export const requireValidApiVersion = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    for (const found of apiVersionFindings(root)) {
      if (!found.unrunnable) continue;
      if (found.kind === "empty") {
        registerDiagnostic(
          found.node,
          "error",
          "No @NApiVersion value provided, so NetSuite refuses the file; use @NApiVersion 2.1.",
        );
      } else if (found.kind === "invalid") {
        registerDiagnostic(
          found.node,
          "error",
          `Invalid @NApiVersion value '${found.value}', so NetSuite refuses the file; use @NApiVersion 2.1.`,
        );
      } else if (found.kind === "missing") {
        registerDiagnostic(
          found.node,
          "error",
          "Missing @NApiVersion 2.1 tag: NetSuite reads this script as SuiteScript 1.0, and it fails as it loads.",
        );
      }
    }
  },
});
