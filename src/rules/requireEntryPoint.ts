import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { entryPointFindings } from "../lib/entry-point-findings.ts";
import { defineRule } from "../lib/file.ts";

// The part of noInvalidEntryPoints that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/references/
// script-type-changes.md`) gives each type's entry points as required names, for
// example a Suitelet's "`onRequest` (required name)". Tier 3, Oracle's "Entry Point
// Script Validation" (chapter_4527904430): an entry point
// script must implement a script type function; the error reference
// (section_4503568059) names "SuiteScript 2.x entry point scripts must implement one
// script type function." Tier 4: acdvs and btonasse `entry-points` ("Enforces the
// inclusion of at least one entry point based on the value provided in the `@NScriptType`
// tag"). Verified (2026.2): NetSuite refuses the script record of a client script that
// returns only `recalc` (docs/verification/results/client-recalc-entry-point.md) and of
// a Suitelet that returns none of its entry points (unrunnable-entry-scripts.md,
// seventh round), which counts for every server script type (ADR 0016). So a `define`
// script with a declared `@NScriptType` that returns none of that type's entry points
// is reported, for the client and server script types whose listed entry points
// NetSuite accepted (nscripttype-value-case.md; the list is in
// src/lib/entry-point-findings.ts). Not reported: EventSubscriber, whose documented entry
// point is `handle` (article_9100524954) but which, Oracle says, deploys only through SDF
// (article_8125656702), where NetSuite's check of it is unverified (the refusal of one that
// returns `handle`, in nscripttype-value-case.md, was in the UI);
// CustomRecordActionScript and SpaServerScript, never made into a script
// record; and the plug-in types, whose entry point names NetSuite may not check. A
// returned value whose names cannot be read (a computed key, a parameter, an object
// another statement may change) is not reported either. A missing required entry point
// next to a valid one, a foreign entry point next to a valid one, inferred types and the
// types left out stay with noInvalidEntryPoints.
// An ES module source with no `define` and a declared `@NScriptType` is read by its
// runtime exports, which its build sets on `exports`: NetSuite reads entry points there
// (unrunnable-entry-scripts.md, fourth round), and refuses the record of a Suitelet
// that exports only a misnamed function (`handleRequest`), or only `export default {
// onRequest }`, compiled by swc and by tsc: NetSuite does not unwrap `default`
// (verified 2026.2, docs/verification/results/compiled-entry-point-shapes.md). So an
// ES module that exports none of its type's entry points by name is reported; one whose
// exports cannot all be read (`export *` from another module, `export =`) is not, nor is one
// that names `exports` itself. One that only sets `module.exports` is: the build's `define`
// lists no `module`. A file whose only module syntax is TypeScript's
// `import x = require("y")` is reported too: that its record is refused is inferred from
// compiled-entry-point-shapes.md (ADR 0016, "one mechanism covers every case it reaches"),
// since tsc 5.9.3 emits the same `define` call, dependencies and exports for it as for
// `import * as x from "y"`.
//
// A `define` given its factory by name (`define([], factory)`) is noInvalidEntryPoints'
// instead (#286), although NetSuite refuses the record of a 2.1 Suitelet whose named factory, a
// function declaration or a `const` arrow, returns no entry point
// (docs/verification/results/named-factory-entry-scripts.md).
export const requireEntryPoint = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(root) {
    for (const found of entryPointFindings(root)) {
      if (!found.unrunnable) continue;
      const { type } = found;
      const unread = found.exportsDefault
        ? " (NetSuite does not read a default export)"
        : "";
      registerDiagnostic(
        found.node,
        "error",
        found.node.kind === "JS_CALL_EXPRESSION"
          ? `@NScriptType ${type.name} returns no ${type.name} entry point, so NetSuite refuses the script record; return one of ${type.entryPoints.join(", ")}.`
          : `@NScriptType ${type.name} exports no ${type.name} entry point by name${unread}, so NetSuite refuses the script record; export one of ${type.entryPoints.join(", ")}.`,
      );
    }
  },
});
