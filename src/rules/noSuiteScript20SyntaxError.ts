import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { modernSyntax } from "../lib/modern-syntax.ts";
import { declaredServerType } from "../lib/script-side.ts";
import { FILE_ROOTS, fileComments, suiteScript20Tag } from "../lib/tags.ts";

// The part of noModernSyntaxInSuiteScript20 that makes a file unrunnable, for `minimal`
// (ADR 0016). Tier 3, Oracle help, "Enabling SuiteScript 2.1 at the Account Level"
// (section_157960966997): "scripts annotated with @NApiVersion 2.x or 2.0 still use
// SuiteScript 2.0 syntax rules when uploaded. Consequently, a script that contains syntax
// supported only in SuiteScript 2.1 returns a syntax error." Verified (2026.2): NetSuite
// refuses the script record of a 2.0 or 2.x Suitelet with each kind marked `refused` in
// src/lib/modern-syntax.ts, tested one at a time, with "SuiteScript 2.0 entry point
// scripts must implement one script type function.", even with "Execute SuiteScript 2.0
// Server Scripts as 2.1" checked (docs/verification/results/es2015-syntax-in-2-0-entry.md,
// unrunnable-entry-scripts.md). A failure verified for one server script type counts for
// all; client scripts, libraries and the other kinds stay with
// noModernSyntaxInSuiteScript20.
export const noSuiteScript20SyntaxError = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    if (!declaredServerType(root)) return;
    const tag = suiteScript20Tag(fileComments(root));
    if (!tag) return;
    const visit = (node: AnyJsAstNode) => {
      const syntax = modernSyntax(node);
      if (syntax?.refused) {
        registerDiagnostic(
          node,
          "error",
          `${syntax.label} is SuiteScript 2.1 syntax, but this script is tagged @NApiVersion ${tag.value}: NetSuite cannot parse it, so it refuses the script record, and a record already on it fails at run time. Change the tag to 2.1.`,
        );
      }
      for (const child of node.children()) visit(child);
    };
    visit(root);
  },
});
