import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { netSuiteRefusesScriptType } from "../lib/script-types.ts";
import { FILE_ROOTS, fileComments, findTag } from "../lib/tags.ts";

// The part of requireScriptType that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/SKILL.md`), validation
// check #4: "Missing @NScriptType | No `@NScriptType` in JSDoc header | Critical".
// Tier 3, Oracle's "SuiteScript 2.1 JSDoc Tags" page lists the values.
// Verified (2026.2): in a 2.1 file, an empty value or one NetSuite does not list is refused
// on File Cabinet upload, by `N/file` save and at script record creation, and an entry
// script that depends on such a library is refused too
// (docs/verification/results/library-load-tags-and-modules.md, unrunnable-entry-scripts.md);
// `EmailCapturePlugin` is refused at upload and at SDF deploy (nscripttype-value-case.md,
// C-033). Values match without regard to case (C-041). Only 2.1 files were tested, so a
// 2.0, 2.x or untagged file stays with requireScriptType, as do `SpaClientScript`
// (SDF accepts it, C-022), the other values NetSuite lists but refuses for 2.1 (refused at
// upload only), and the values this package does not know.
export const noUnsupportedScriptType = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const comments = fileComments(root);
    const version = findTag(comments, "NApiVersion")?.value;
    if (version !== "2.1") return;
    const tag = findTag(comments, "NScriptType");
    if (!tag || !netSuiteRefusesScriptType(tag.value)) return;
    registerDiagnostic(
      tag.comment,
      "error",
      tag.value
        ? `NetSuite does not accept @NScriptType '${tag.value}' and refuses the file; use a script type from Oracle's SuiteScript 2.1 JSDoc Tags page.`
        : "No @NScriptType value provided, so NetSuite refuses the file; name the script type, for example @NScriptType Suitelet.",
    );
  },
});
