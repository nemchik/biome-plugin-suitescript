import type { JsCallExpression } from "@biomejs/runtime/plugin";
import { parseDefine } from "./define.ts";
import { amdReturnedNames, mayExportEntryPoints } from "./entry-points.ts";
import { declaredType, isFirstDefine } from "./script-side.ts";
import type { ScriptType } from "./script-types.ts";

/**
 * The script types whose script record NetSuite is verified to refuse when the file
 * returns none of the entry points src/lib/script-types.ts lists (2026.2), and whose
 * listed names NetSuite is verified to accept. NetSuite refuses a client script that
 * returns only `recalc` (docs/verification/results/client-recalc-entry-point.md) and a
 * Suitelet that returns none of its entry points (a 2.x one at SDF deploy,
 * unrunnable-entry-scripts.md, seventh round; a 2.1 one returning only `beforeLoad` at
 * File Cabinet upload, nscripttype-value-case.md); a failure at script record creation verified for one server script type
 * counts for every server script type (ADR 0016). Each type here had a script record
 * created with an entry point from its list (nscripttype-value-case.md).
 *
 * Left out, since a missing entry point is not shown to refuse them, or their names
 * are not shown to be right: EventSubscriber (NetSuite refuses one that returns
 * `handle`, the name listed, so its real names are unknown), CustomRecordActionScript
 * (the feature is off in the sandbox, so no record was made), SpaServerScript (its
 * upload went to the SPA page, not a script record), and the plug-in types
 * (CustomGLPlugin, DatasetBuilderPlugin, WorkbookBuilderPlugin, BankConnectivityPlugin,
 * FiConnectivityPlugin, FiParserPlugin, and those with no listed entry points):
 * plug-ins given a placeholder entry point got past Create Script Record, the step
 * where the EventSubscriber was refused, so NetSuite may not check a plug-in's entry
 * point names there (nscripttype-value-case.md).
 */
const VERIFIED_TYPES = new Set([
  "BundleInstallationScript",
  "ClientScript",
  "MapReduceScript",
  "MassUpdateScript",
  "Portlet",
  "Restlet",
  "ScheduledScript",
  "SDFInstallationScript",
  "Suitelet",
  "UserEventScript",
  "WorkflowActionScript",
]);

/**
 * The declared script type when a `define()` call's module returns none of its entry
 * points: NetSuite refuses such a script record ("SuiteScript 2.1 entry point scripts
 * must implement one script type function."), for the types in VERIFIED_TYPES only.
 * Undefined when the names cannot be read statically, and for any `define()` but the
 * file's first, which NetSuite runs, and for a module that may set its entry points on
 * `exports` or `module.exports`.
 */
export function typeWithNoEntryPoint(
  call: JsCallExpression,
): ScriptType | undefined {
  const def = parseDefine(call);
  if (!def || !isFirstDefine(call) || mayExportEntryPoints(def))
    return undefined;
  const declared = declaredType(call);
  if (!declared || !VERIFIED_TYPES.has(declared.name)) return undefined;
  const names = amdReturnedNames(def);
  if (!names) return undefined;
  return names.some((n) => declared.entryPoints.includes(n))
    ? undefined
    : declared;
}
