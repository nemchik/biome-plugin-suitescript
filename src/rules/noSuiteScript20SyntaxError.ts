import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { modernSyntaxFindings } from "../lib/modern-syntax.ts";
import { FILE_ROOTS } from "../lib/tags.ts";

// The part of noModernSyntaxInSuiteScript20 that makes a file unrunnable, for `minimal`
// (ADR 0016). Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/references/
// conversion-guide.md`, step 2c, "Target 2.1 Only"): "Use `@NApiVersion 2.1` (not 2.0 or
// 2.x) to enable modern JavaScript features". Tier 3, Oracle help, "Enabling
// SuiteScript 2.1 at the Account Level" (section_157960966997): "scripts annotated with
// @NApiVersion 2.x or 2.0 still use SuiteScript 2.0 syntax rules when uploaded.
// Consequently, a script that contains syntax supported only in SuiteScript 2.1 returns
// a syntax error." Verified (2026.2): NetSuite refuses the script record of a 2.0
// Suitelet with each kind marked `refused` in src/lib/modern-syntax.ts, tested one at a
// time, with "SuiteScript 2.0 entry point scripts must implement one script type
// function.", and of a 2.x Suitelet with an arrow function or `let`. The other kinds
// were not tried one at a time under 2.x, and are reported there too: NetSuite reads a
// 2.0 and a 2.x file with the same parser, Rhino, to create the record, so a kind
// refused under 2.0 is refused by the same mechanism under 2.x (ADR 0016, amendment
// "one mechanism covers every case it reaches"). An arrow function was still refused
// with "Execute SuiteScript 2.0 Server Scripts as 2.1" checked, and an arrow function
// and `let` with "Execute SuiteScript 2.x Server Scripts as" set to 2.1: NetSuite reads
// the file with Rhino to create the record, whatever engine runs it
// (docs/verification/results/es2015-syntax-in-2-0-entry.md, unrunnable-entry-scripts.md,
// first and eighth rounds). A failure verified for one server script type counts for
// all. A 2.0 and a 2.x client script with an arrow function were refused the same way,
// so client scripts are reported too (maintainer decision, 2026-12-18: same parser,
// same refusal; only the arrow function was tested in a client script). Libraries,
// scripts whose type is only implied, and the kinds not refused stay with
// noModernSyntaxInSuiteScript20.
// The message says a record already on the file fails at run time only for a 2.0
// server script: that was verified for a 2.0 Suitelet (es2015-syntax-in-2-0-entry.md,
// step 5). A 2.x record runs on 2.1 when "Execute SuiteScript 2.x Server Scripts as" is
// 2.1, and a client script runs in the user's browser, at the browser's language level
// (ecmascript-level.md), so nothing says either fails there.
// A TypeScript or ES module source (a top-level `import` or `export`, #289) is skipped:
// NetSuite parses the compiled file, whose syntax the build target decides (ADR 0017).
// noOldApiVersion still reports its tag. Tier 0, ADR 0004 names this rule among those
// that flag what a 2.0 or 2.x tag breaks. The split is decided once, in
// src/lib/modern-syntax.ts.
export const noSuiteScript20SyntaxError = defineRule({
  query: ast(...FILE_ROOTS),
  run(root, context) {
    const found = modernSyntaxFindings(root, context.filePath);
    if (!found) return;
    const { tag } = found;
    const runTime =
      classify(root).declaredServerType && tag.value === "2.0"
        ? ", and a record already on it fails at run time under SuiteScript 2.0"
        : "";
    for (const { node, label, unrunnable } of found.findings) {
      if (!unrunnable) continue;
      registerDiagnostic(
        node,
        "error",
        `${label} is SuiteScript 2.1 syntax, but this script is tagged @NApiVersion ${tag.value}: NetSuite cannot parse it, so it refuses the script record${runTime}. Change the tag to 2.1.`,
      );
    }
  },
});
