import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { typeByName } from "../lib/inference.ts";
import {
  FILE_ROOTS,
  fileComments,
  findTag,
  impliedScriptTypes,
  refusedScriptTypeTag,
  reportRepeatedTag,
  rootItems,
} from "../lib/tags.ts";

// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/SKILL.md`), validation
// check #4: "Missing @NScriptType | No `@NScriptType` in JSDoc header | Critical".
// Tier 3, Oracle's "SuiteScript 2.1 JSDoc Tags" page: `@NScriptType` is "Required for
// entry point scripts", and "SuiteScript 2.1 Anatomy of a Script": "The value isn't case
// sensitive". Verified (2026.2): SDF and the File Cabinet accept every value in any
// case (C-041, docs/verification/results/nscripttype-value-case.md), so values match
// without regard to case. Oracle's "Entry Point Script Validation Error Reference" says
// MISSING_SCRIPT_TYPE "occurs if you try to create a script record for a SuiteScript
// 2.1 script that doesn't include the @NScriptType JSDoc tag". Verified (2026.2,
// docs/verification/results/missing-scripttype-tag.md): the upload passes, but Create
// Script Record and SDF object creation refuse the file with "@NScriptType is mandatory
// for SuiteScript 2.x entry point scripts." So this is `error`, in `recommended`.
//
// A file is reported for a missing tag only when its entry points imply a script
// type, so untagged libraries and SPA client scripts (Oracle's page shows them with no
// tags) are left alone. The valid values and the source of each are in
// `src/lib/script-types.ts`: every value confirmed to exist (an Oracle skill or page
// cites it, or a verification shows NetSuite knows it) is valid, even where the
// sandbox refused it because its account feature is off or SDF has no object for it
// (ADR 0016, amendment 2026-12-20). So `ConsolidatedRateAdjustorPlugin`,
// `PromotionsPlugin`, `ShippingPartnersPlugin` (Oracle's JSDoc tags page),
// `AdvancedRevRecPlugin`, `WebApplication` (NetSuite's tag value list),
// `BankConnectivityPlugin` (Oracle's Bank Connectivity plug-in page; in a 2.1 file it is
// noUnsupportedScriptType's, below), `FiConnectivityPlugin` and `FiParserPlugin` (Oracle's plug-in pages and
// NetSuite's tag value list; SDF created a 2.1 FI Connectivity plug-in,
// docs/verification/results/n-plugins-modules.md) are valid (C-033), as are `ocrplugin`
// and `plugintype` (NetSuite's tag value list only).
// `CustomGLPlugin` is valid: SDF creates a 2.1 Custom GL plug-in, and it runs and adds
// lines (C-033, verified: docs/verification/results/custom-gl-plugin-21.md). Not valid:
// `SpaClientScript` (no Oracle page shows it as a value, the SAFE guide contradicts
// itself on it, and File Cabinet upload rejects it as an unsupported script type,
// though SDF and the SPA runtime ignore it: C-022, verified:
// docs/verification/results/spa-client-script-type.md), and `EmailCapturePlugin`,
// `BankStatementParserPlugin` and `PlatformExtensionPlugin`, which NetSuite does not
// support in 2.1 (refused at upload and at SDF creation with no feature involved;
// Oracle lists Email Capture as 1.0 only), although such a plug-in may still work in
// an older version (C-033, verified).
//
// Split for `minimal` (#257, docs/rule-priority.md "Splitting a rule"): in a 2.1 file,
// a value NetSuite refuses (empty, unlisted, or `EmailCapturePlugin`,
// `BankStatementParserPlugin`, `PlatformExtensionPlugin` or `BankConnectivityPlugin`) is
// noUnsupportedScriptType's.
// This rule keeps the other invalid values: those in 2.0, 2.x and untagged files,
// `SpaClientScript`, and `example` and `testplugin`, which NetSuite's tag value list
// names but which are internal values, not real script types (maintainer decision,
// 2026-12-20).
//
// SDF reads the first `@NScriptType` in a block, even one inside the description
// (verified: nscripttype-value-case.md), so a second one in the same block is
// reported: `error` when its value differs from the first (the script gets the type
// of the first, or fails to deploy), `warn` when it repeats it (ignored, harmless).
export const requireScriptType = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const comments = fileComments(root);
    const tag = findTag(comments, "NScriptType");
    if (tag) {
      // A refused value in a 2.1 file is noUnsupportedScriptType's.
      if (refusedScriptTypeTag(comments)) {
        reportRepeatedTag(tag, "NScriptType", "SDF uses");
        return;
      }
      if (!tag.value) {
        registerDiagnostic(
          tag.comment,
          "error",
          "No @NScriptType value provided; name the script type, for example @NScriptType Suitelet.",
        );
      } else if (!typeByName(tag.value)) {
        registerDiagnostic(
          tag.comment,
          "error",
          `Invalid @NScriptType value '${tag.value}'; use a script type from Oracle's SuiteScript 2.1 JSDoc Tags page.`,
        );
      }
      reportRepeatedTag(tag, "NScriptType", "SDF uses");
      return;
    }
    const implied = impliedScriptTypes(root);
    if (!implied) return;
    const names = implied.map((t) => t.name).join(" or ");
    registerDiagnostic(
      rootItems(root)[0] ?? root,
      "error",
      names
        ? `Missing @NScriptType tag; the returned entry points imply ${names}.`
        : "Missing @NScriptType tag: an entry point script must declare its script type.",
    );
  },
});
