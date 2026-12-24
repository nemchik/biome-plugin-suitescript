import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { entryPointFindings } from "../lib/entry-point-findings.ts";
import { defineRule } from "../lib/file.ts";

// Checks the entry points a module returns against its script type. Tier 1, Oracle's
// upgrade skill (`netsuite-suitescript-upgrade/references/script-type-changes.md`), gives
// each type's entry points as required names, for example a Suitelet's "`onRequest`
// (required name)". Tier 3, Oracle help, "Entry Point Script Validation"
// (chapter_4527904430) and its errors (section_4503568059). Tier 4: acdvs and btonasse
// `entry-points`. With a valid
// @NScriptType the declared type wins: entry points it does not support, or a
// missing required one, are reported (spec #192, user stories 59 and 60). Without
// one, the type is inferred from the entry points, which must belong to one type
// and include its required ones; modules that return no distinctive entry point
// (libraries) are ignored. Entry points that can't be read statically are skipped,
// and so is a module that lists `exports` or `module` (compiled ES modules set entry
// points there, and NetSuite reads them: unrunnable-entry-scripts.md), or an ES module that
// uses `exports` and declares none of its own.
// Split for `minimal` (#257): a `define` script that returns none of its declared
// type's entry points is requireEntryPoint's (the first `define` only) for the types
// where NetSuite is verified to refuse its record; this rule keeps the other types. The
// checks and the split live in src/lib/entry-point-findings.ts. An ES module that
// exports none of its declared type's entry points by name is requireEntryPoint's too
// (#271), and one whose export names cannot all be read (a destructuring declaration,
// `export *` from another module, `export =`) is skipped. A `define` given its factory by
// name is all this rule's (#286), although NetSuite refuses the record of a 2.1 Suitelet whose
// named factory, a function declaration or a `const` arrow, returns no entry point
// (docs/verification/results/named-factory-entry-scripts.md).
export const noInvalidEntryPoints = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(root) {
    for (const found of entryPointFindings(root)) {
      if (found.unrunnable) continue;
      registerDiagnostic(found.node, "error", found.message);
    }
  },
});
