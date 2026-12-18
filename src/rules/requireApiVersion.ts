import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  FILE_ROOTS,
  fileComments,
  findTag,
  impliesScriptType,
  reportRepeatedTag,
  rootItems,
} from "../lib/tags.ts";

// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/SKILL.md`), validation
// check #3: "Missing @NApiVersion | No `@NApiVersion` in JSDoc header | Critical".
// Tier 3, Oracle's "SuiteScript 2.1 JSDoc Tags" page: `@NApiVersion` is "Required for
// entry point scripts". Oracle's "Entry Point Script Validation Error Reference" says
// both fail on upload: FAILED_TO_VALIDATE_SCRIPT_FILE "if your script is formatted
// correctly for SuiteScript 2.1 in all ways except that it is missing the @NApiVersion
// JSDoc tag", and INVALID_API_VERSION, "Valid values are: 2.0, 2.1, 2.x, and 2.X".
// Verified (2026.2, docs/verification/results/apiversion-invalid-value.md): an invalid
// value (3.0) is refused on File Cabinet upload and at SDF object creation ("Invalid
// JSDoc tag value; valid values are: @NApiVersion [2.X, 2.x, 2.0, 2.1]") and at Create
// Script Record, so it never becomes a script record (SDF's local validation reads it
// as 1.0 and asks for `defaultfunction` instead).
// Verified (2026.2, docs/verification/results/missing-apiversion-tag.md): a file with no
// tag uploads silently, but it is read as SuiteScript 1.0 everywhere (Create Script
// Record offers 1.0 types, SDF asks for `defaultfunction`), and the 1.0 record it makes
// fails at run (`ReferenceError: "define" is not defined.`). So the script still
// breaks, though not on upload: this is `error`, in `recommended`.
//
// A script is a file with an `@NScriptType` tag, or whose entry points imply a script
// type. Untagged libraries are left alone (the opt-in rule for them is separate). The
// value `1.0` is not invalid here: the upgrade skill reads `@NApiVersion 1.0` as a
// SuiteScript 1.0 script, and `noOldApiVersion` reports it. Oracle's error reference
// lists only 2.0, 2.1, 2.x and 2.X as valid, but SDF reads 1.0 as a SuiteScript 1.0
// script rather than INVALID_API_VERSION (C-034, verified). Tag names match without
// regard to case, as NetSuite reads them (docs/verification/results/sdf-validate-tags.md).
//
// SDF and NetSuite read the first `@NApiVersion` in a block, even one mid-sentence in a
// description: a description line mentioning the tag above the real one made SDF read
// every file as SuiteScript 1.0 (verified 2026.2:
// docs/verification/results/script-record-api-version.md), and the first tag sets the
// script record's API version. So a second one in the same block is reported, as
// requireScriptType reports a second `@NScriptType`: `error` when its value differs from
// the first (the file gets the first value, or fails to deploy), `warn` when it repeats
// it (ignored, harmless). It lives here because this rule owns the tag's validity; the
// check runs on every tagged file, libraries included, since NetSuite validates a
// library's tag too (docs/verification/results/apiversion-tag-in-library-body.md).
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
      reportRepeatedTag(tag, "NApiVersion", "SDF and NetSuite use");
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
