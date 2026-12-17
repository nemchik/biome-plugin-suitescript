import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { typeByName } from "../lib/inference.ts";
import {
  FILE_ROOTS,
  fileComments,
  findTag,
  impliedScriptTypes,
  rootItems,
} from "../lib/tags.ts";

// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/SKILL.md`), validation
// check #4: "Missing @NScriptType | No `@NScriptType` in JSDoc header | Critical".
// Tier 3, Oracle's "SuiteScript 2.1 JSDoc Tags" page: `@NScriptType` is "Required for
// entry point scripts", and "SuiteScript 2.1 Anatomy of a Script": "The value isn't case
// sensitive". SDF rejects `@NScriptType suitelet` (C-041,
// docs/verification/results/sdf-validate-tags.md), but values still match without
// regard to case (spec #192, user story 65) until the maintainer decides. Oracle's "Entry Point Script Validation Error Reference" says
// MISSING_SCRIPT_TYPE "occurs if you try to create a script record for a SuiteScript
// 2.1 script that doesn't include the @NScriptType JSDoc tag" (unverified here). So
// this is `error`, in `recommended`.
//
// A file is reported for a missing tag only when its entry points imply a script
// type, so untagged libraries and SPA client scripts (Oracle's page shows them with no
// tags) are left alone. The valid values and the source of each are in
// `src/lib/script-types.ts`. `SpaClientScript` is not one: no Oracle page shows it
// as a value, and the SAFE guide contradicts itself on it (C-022). `CustomGLPlugin`
// and `EmailCapturePlugin` are valid because the JSDoc tags page lists them, though
// Oracle's plug-in table says they are SuiteScript 1.0 only; SDF accepts a 2.1
// `CustomGLPlugin` (C-033, verified).
export const requireScriptType = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const tag = findTag(fileComments(root), "NScriptType");
    if (tag) {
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
