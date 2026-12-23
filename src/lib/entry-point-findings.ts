import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { esExportNames, esRuntimeExports } from "./biome-modules.ts";
import { classify } from "./classify.ts";
import { parseDefine } from "./define.ts";
import { amdReturnedNames, mayExportEntryPoints } from "./entry-points.ts";
import { declaredProblems, inferredProblems } from "./inference.ts";
import type { ScriptType } from "./script-types.ts";
import type { SplitFinding } from "./split.ts";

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
function typeWithNoEntryPoint(call: JsCallExpression): ScriptType | undefined {
  const def = parseDefine(call);
  const file = classify(call);
  if (!def || !file.firstDefine || mayExportEntryPoints(def)) return undefined;
  const declared = file.declaredType;
  if (!declared || !VERIFIED_TYPES.has(declared.name)) return undefined;
  const names = amdReturnedNames(def);
  if (!names) return undefined;
  return names.some((n) => declared.entryPoints.includes(n))
    ? undefined
    : declared;
}

/**
 * The declared script type when an ES module NetSuite reads (`esScript`) exports none
 * of its entry points at run time: its build sets the exports on `exports`, which
 * NetSuite reads, and it refuses the record of a Suitelet that exports only a misnamed
 * function, or only `default` (`export default { onRequest }`, in swc's and tsc's AMD
 * output: NetSuite does not unwrap it), the same way as a `define` that returns none
 * (verified 2026.2, docs/verification/results/compiled-entry-point-shapes.md). For the
 * types in VERIFIED_TYPES only; undefined when an export's name cannot be read
 * (`export *` from another module, `export =`).
 */
function esTypeWithNoEntryPoint(
  root: AnyJsAstNode,
): { type: ScriptType; exportsDefault: boolean } | undefined {
  const file = classify(root);
  if (!file.esScript) return undefined;
  const declared = file.declaredType;
  if (!declared || !VERIFIED_TYPES.has(declared.name)) return undefined;
  const names = esRuntimeExports(root);
  if (!names) return undefined;
  return names.some((n) => declared.entryPoints.includes(n))
    ? undefined
    : { exportsDefault: names.includes("default"), type: declared };
}

/** The node an ES module's entry point finding is reported on: its items. */
function esReportNode(root: AnyJsAstNode): AnyJsAstNode {
  return root.children().find((c) => c.kind === "JS_MODULE_ITEM_LIST") ?? root;
}

/** A script that returns none of its declared type's entry points: unrunnable. */
interface NoEntryPoint extends SplitFinding {
  node: AnyJsAstNode;
  unrunnable: true;
  type: ScriptType;
  /** An ES module that has a default export, which NetSuite does not read. */
  exportsDefault?: boolean;
}

/** Any other entry point problem: not unrunnable, or not verified to be. */
interface EntryPointProblem extends SplitFinding {
  node: AnyJsAstNode;
  unrunnable: false;
  message: string;
}

/**
 * A problem with a module's entry points: noInvalidEntryPoints', or requireEntryPoint's
 * when unrunnable.
 */
export type EntryPointFinding = NoEntryPoint | EntryPointProblem;

/**
 * The entry points a `define()` call's module or an ES module returns, checked against
 * its script type. With a valid `@NScriptType` the declared type wins: entry points it
 * does not support, or a missing required one, are problems. Without one, the type is
 * inferred from the entry points, which must belong to one type and include its
 * required ones; a module that returns no distinctive entry point (a library) has no
 * finding. Entry points that cannot be read statically are skipped, and so is a module
 * that lists `exports` or `module` (compiled ES modules set entry points there, and
 * NetSuite reads them: unrunnable-entry-scripts.md). Only the file's first `define` is
 * checked, with or without a declared type: NetSuite uses it alone, and a file that
 * calls `define` is never read as an ES module. Without a declared type, only an ES
 * module that imports or re-exports an `N/` module is a script. Unrunnable: the first `define` of a
 * script whose declared type is in VERIFIED_TYPES and that returns none of its entry
 * points (typeWithNoEntryPoint), or an ES module with that type that exports none at
 * run time (esTypeWithNoEntryPoint); that is the module's only finding.
 */
export function entryPointFindings(node: AnyJsAstNode): EntryPointFinding[] {
  let names: string[] | undefined;
  let reportOn = node;
  let declared: ScriptType | undefined;
  if (node.kind === "JS_CALL_EXPRESSION") {
    const missing = typeWithNoEntryPoint(node);
    if (missing) return [{ node, type: missing, unrunnable: true }];
    const def = parseDefine(node);
    const file = classify(node);
    // NetSuite uses only the first `define`; noMultipleDefine reports the rest.
    if (!def || !file.firstDefine || mayExportEntryPoints(def)) return [];
    names = amdReturnedNames(def);
    declared = file.declaredType;
  } else if (node.kind === "JS_MODULE") {
    const missing = esTypeWithNoEntryPoint(node);
    if (missing) {
      return [{ ...missing, node: esReportNode(node), unrunnable: true }];
    }
    // An export whose name cannot be read (a destructuring declaration, `export *`
    // from another module, `export =`) may hold an entry point.
    if (!esRuntimeExports(node)) return [];
    // AMD files parse as modules too, and export nothing; so do ES modules with
    // only a default export, which can't be read statically.
    names = esExportNames(node);
    const file = classify(node);
    declared = names.length ? file.declaredType : undefined;
    // A file that calls `define` is read by its first `define`, ES syntax or not.
    if (!names.length || file.callsDefine) return [];
    if (!declared && !file.netSuiteEsModule) return [];
    reportOn = esReportNode(node);
  }
  if (!names) return [];
  const problems = declared
    ? declaredProblems(declared.name, names)
    : inferredProblems(names);
  return problems.map((message) => ({
    message,
    node: reportOn,
    unrunnable: false,
  }));
}
