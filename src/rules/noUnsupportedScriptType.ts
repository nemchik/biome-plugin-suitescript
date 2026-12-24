import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { scriptTypeFindings } from "../lib/script-type-tag.ts";
import { FILE_ROOTS } from "../lib/tags.ts";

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
// (nscripttype-value-case.md, C-033), and `BankConnectivityPlugin`, refused at upload
// with Server SuiteScript, the one feature Oracle says it needs, on (it has no SDF
// object; Oracle's only sample is 2.0). Values match without regard to case (C-041). Only
// 2.1 files were tested, so a 2.0, 2.x or untagged file stays with requireScriptType
// (Tier 0, ADR 0004 names it among the `minimal` rules that read the tag only to stay
// within what was verified), as does `SpaClientScript` (SDF accepts it, C-022). The
// other values in the list that upload refused for 2.1 in the sandbox are not
// reported: each is confirmed to exist (Oracle's JSDoc tags page, NetSuite's tag value
// list or a script record created from it), and a refusal where the type's account
// feature is off, or for a type SDF has no script object for, is not evidence against
// it, so they are allowed (ADR 0016, amendment 2026-12-20; C-033):
// `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin`, `ShippingPartnersPlugin`,
// `AdvancedRevRecPlugin` and `WebApplication` (no feature for it could be identified,
// so a refusal is not evidence against it). The four this rule reports are refused in
// 2.1 with no feature off; a legacy plug-in of such a type that still works in an
// older version is reported all the same, and has to be updated, replaced or retired.
export const noUnsupportedScriptType = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    for (const found of scriptTypeFindings(root)) {
      // Only a value is ever unrunnable (ScriptTypeFinding), so this narrows to one.
      if (!found.unrunnable) continue;
      registerDiagnostic(
        found.node,
        "error",
        found.value
          ? `NetSuite does not accept @NScriptType '${found.value}' and refuses the file; use a script type from Oracle's SuiteScript 2.1 JSDoc Tags page.`
          : "No @NScriptType value provided, so NetSuite refuses the file; name the script type, for example @NScriptType Suitelet.",
      );
    }
  },
});
