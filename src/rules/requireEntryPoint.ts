import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { typeWithNoEntryPoint } from "../lib/missing-entry-point.ts";

// The part of entryPoints that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/references/
// script-type-changes.md`) gives each type's entry points as required names, for
// example a Suitelet's "`onRequest` (required name)". Tier 3, Oracle's "Entry Point
// Script Validation" (chapter_4527904430): an entry point
// script must implement a script type function; the error reference
// (section_4503568059) names "SuiteScript 2.x entry point scripts must implement one
// script type function." Tier 4: acdvs and btonasse `entry-points` ("Enforces the
// inclusion of at least one entry point based on the value provided in the `@NScriptType`
// tag"). Verified (2026.2): NetSuite refuses the script record of a
// client script that returns only `recalc` and of an EventSubscriber that returns only
// `handle` (docs/verification/results/client-recalc-entry-point.md,
// nscripttype-value-case.md), and of a 2.x Suitelet that returns none of its entry
// points (unrunnable-entry-scripts.md, seventh round); src/lib/script-types.ts still lists `handle` as the
// EventSubscriber entry point, so that file is not reported yet (a separate issue). So a
// `define` script with a declared `@NScriptType` that
// returns none of that type's entry points is reported, client scripts included. A
// missing required entry point next to a valid one, a foreign entry point next to a
// valid one, ES modules and inferred types stay with entryPoints.
export const requireEntryPoint = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const type = typeWithNoEntryPoint(node);
    if (!type) return;
    registerDiagnostic(
      node,
      "error",
      `@NScriptType ${type.name} returns no ${type.name} entry point, so NetSuite refuses the script record; return one of ${type.entryPoints.join(", ")}.`,
    );
  },
});
