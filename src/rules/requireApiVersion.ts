import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  FILE_ROOTS,
  fileComments,
  findTag,
  impliesScriptType,
  rootItems,
} from "../lib/tags.ts";

// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/SKILL.md`), validation
// check #3: "Missing @NApiVersion | No `@NApiVersion` in JSDoc header | Critical".
// Tier 3, Oracle's "SuiteScript 2.1 JSDoc Tags" page: `@NApiVersion` is "Required for
// entry point scripts". Oracle's "Entry Point Script Validation Error Reference" says
// both fail on upload (unverified here): FAILED_TO_VALIDATE_SCRIPT_FILE "if your script is
// formatted correctly for SuiteScript 2.1 in all ways except that it is missing the
// @NApiVersion JSDoc tag", and INVALID_API_VERSION, "Valid values are: 2.0, 2.1, 2.x,
// and 2.X". So this is `error`, in `recommended`.
//
// A script is a file with an `@NScriptType` tag, or whose entry points imply a script
// type. Untagged libraries are left alone (the opt-in rule for them is separate). The
// value `1.0` is not invalid here: the upgrade skill reads `@NApiVersion 1.0` as a
// SuiteScript 1.0 script, and `noOldApiVersion` reports it. Oracle's error reference
// lists only 2.0, 2.1, 2.x and 2.X as valid, but SDF reads 1.0 as a SuiteScript 1.0
// script rather than INVALID_API_VERSION (C-034, verified). Tag names match without
// regard to case, as NetSuite reads them (docs/verification/results/sdf-validate-tags.md).
const VALID = new Set(["1.0", "2.0", "2.x", "2.1"]);

export const requireApiVersion = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const comments = fileComments(root);
    const tag = findTag(comments, "NApiVersion");
    if (tag) {
      if (!tag.value) {
        registerDiagnostic(
          tag.comment,
          "error",
          "No @NApiVersion value provided; use @NApiVersion 2.1.",
        );
      } else if (!VALID.has(tag.value.toLowerCase())) {
        registerDiagnostic(
          tag.comment,
          "error",
          `Invalid @NApiVersion value '${tag.value}'; use @NApiVersion 2.1.`,
        );
      }
      return;
    }
    if (!findTag(comments, "NScriptType") && !impliesScriptType(root)) return;
    const first = rootItems(root)[0];
    registerDiagnostic(
      first ?? root,
      "error",
      "Missing @NApiVersion 2.1 tag: an entry point script must declare its SuiteScript version.",
    );
  },
});
