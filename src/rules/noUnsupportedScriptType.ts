import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { FILE_ROOTS, fileComments, refusedScriptTypeTag } from "../lib/tags.ts";

// The part of requireScriptType that makes a file unrunnable, for `minimal` (ADR 0016).
// No Tier 1 source speaks to the values. Tier 3, Oracle's "SuiteScript 2.1 JSDoc Tags"
// page lists them in a table (no sentence to quote), and its "Entry Point Script
// Validation Error Reference" names the validation errors. Tier 4: acdvs and btonasse
// `script-type` ("Enforces valid `@NScriptType` tag values"). The list this rule uses is
// NetSuite's own: the values in the second list of its FAILED_TO_VALIDATE_SCRIPT_FILE
// message, the values its tag validator knows (quoted in
// docs/verification/results/library-load-tags-and-modules.md), not the first, of the
// types supported in 2.1.
// Verified (2026.2): in a 2.1 file, an empty value or one outside that second list is refused
// on File Cabinet upload, by `N/file` save and at script record creation, and an entry
// script that depends on such a library is refused too
// (docs/verification/results/library-load-tags-and-modules.md, unrunnable-entry-scripts.md);
// `EmailCapturePlugin`, `BankStatementParserPlugin` and `PlatformExtensionPlugin` are in
// that list but refused as unsupported 2.1 types at upload and at SDF deploy
// (nscripttype-value-case.md, C-033). Values match without regard to case (C-041). Only
// 2.1 files were tested, so a 2.0, 2.x or untagged file stays with requireScriptType
// (Tier 0, ADR 0004 names it among the `minimal` rules that read the tag only to stay
// within what was verified), as do `SpaClientScript` (SDF accepts it, C-022) and the
// values NetSuite lists that this package does not know. So do the listed values File
// Cabinet upload refuses in a 2.1 file but SDF creation could not be tried for
// (nscripttype-value-case.md, C-033): SDF uploads a file without checking its type tag
// (C-022), so a failure every time is not shown for an SDF project.
// `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin`, `ShippingPartnersPlugin` and
// `AdvancedRevRecPlugin` need an account feature that is off in the sandbox for SDF to
// create them; `BankConnectivityPlugin` and `WebApplication` have no SDF script object.
export const noUnsupportedScriptType = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const tag = refusedScriptTypeTag(fileComments(root));
    if (!tag) return;
    registerDiagnostic(
      tag.comment,
      "error",
      tag.value
        ? `NetSuite does not accept @NScriptType '${tag.value}' and refuses the file; use a script type from Oracle's SuiteScript 2.1 JSDoc Tags page.`
        : "No @NScriptType value provided, so NetSuite refuses the file; name the script type, for example @NScriptType Suitelet.",
    );
  },
});
