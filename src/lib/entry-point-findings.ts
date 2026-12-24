import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { descendants } from "./ast.ts";
import { esExportNames, esRuntimeExports } from "./biome-modules.ts";
import { classify, findFirstDefine } from "./classify.ts";
import {
  declaresOwn,
  type ParsedDefine,
  parseDefine,
  parseNamedDefine,
} from "./define.ts";
import {
  amdReturnedNames,
  mayExportEntryPoints,
  readableReturnedNames,
} from "./entry-points.ts";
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
 * are not shown to be right: EventSubscriber (Oracle documents `handle`, but deploys the
 * type only through SDF, where a refusal is untested), CustomRecordActionScript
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
 * The declared script type when a file's first `define()`, with an inline factory, returns
 * none of its entry points: NetSuite refuses such a script record ("SuiteScript 2.1 entry
 * point scripts must implement one script type function."), for the types in
 * VERIFIED_TYPES only.
 * Undefined when the names cannot be read statically. A named factory (parseNamedDefine)
 * is left to noInvalidEntryPoints, although NetSuite refuses a 2.1 Suitelet's record for one
 * too, when it is a function declaration or a `const` arrow
 * (docs/verification/results/named-factory-entry-scripts.md).
 */
function typeWithNoEntryPoint(def: ParsedDefine): ScriptType | undefined {
  const declared = classify(def.call).declaredType;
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
 * (`export *` from another module, `export =`), and when the file names `exports`
 * (namesExports), even one of its own: a wrapper may be given the build's.
 */
function esTypeWithNoEntryPoint(
  root: AnyJsAstNode,
): { type: ScriptType; exportsDefault: boolean } | undefined {
  const declared = classify(root).declaredType;
  if (!declared || !VERIFIED_TYPES.has(declared.name)) return undefined;
  const names = esRuntimeExports(root);
  if (!names) return undefined;
  if (names.some((n) => declared.entryPoints.includes(n))) return undefined;
  return namesExports(root)
    ? undefined
    : { exportsDefault: names.includes("default"), type: declared };
}

/**
 * Whether the file uses the name `exports`: tsc keeps `exports.onRequest = ...` as it is,
 * on the object NetSuite reads. Not `module`: the build's `define` does not list it and NetSuite
 * has none (server-globals-browser-node.md), so `module.exports = ...` sets no entry point.
 */
const namesExports = (root: AnyJsAstNode): boolean =>
  [...descendants(root)].some(
    (n) => n.kind === "JS_REFERENCE_IDENTIFIER" && n.text === "exports",
  );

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

/**
 * Any other entry point problem: not unrunnable, not verified to be, or a named factory's
 * (typeWithNoEntryPoint).
 */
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
 * The entry points that the module of the file with this `root` returns, checked against
 * its script type. With a valid `@NScriptType` the declared type wins: entry points it
 * does not support, or a missing required one, are problems. Without one, the type is
 * inferred from the entry points, which must belong to one type and include its
 * required ones; a module that returns no distinctive entry point (a library) has no
 * finding. Entry points that cannot be read statically are skipped, and when only some
 * can be read, no entry point is reported as missing. Skipped too is a module
 * that lists `exports` or `module` (compiled ES modules set entry points there, and
 * NetSuite reads them: unrunnable-entry-scripts.md), or an ES module that uses `exports`
 * and declares none of its own. Only the file's first `define`, with
 * its factory inline or given by name (parseNamedDefine), is checked, with or without a
 * declared type: NetSuite uses it alone, and a file that calls `define` is never read as
 * an ES module. A file with a `define` of its own (hasOwnDefine) is read neither way and has
 * no finding. Without a declared type, only an ES module that imports or re-exports an
 * `N/` module is a script. Unrunnable: the first `define` of a
 * script whose declared type is in VERIFIED_TYPES and whose inline factory returns none
 * of its entry points (typeWithNoEntryPoint), or an ES module with that type that exports none at
 * run time (esTypeWithNoEntryPoint); that is the module's only finding.
 */
export function entryPointFindings(root: AnyJsAstNode): EntryPointFinding[] {
  let names: string[] | undefined;
  let complete = true;
  let reportOn = root;
  let declared: ScriptType | undefined;
  // NetSuite uses only the first `define`, and a file that calls it is read by it, ES
  // syntax or not; noMultipleDefine reports the rest.
  const first = findFirstDefine(root);
  if (first) {
    const inline = parseDefine(first);
    const def = inline ?? parseNamedDefine(first);
    if (!def || mayExportEntryPoints(def)) return [];
    const missing = inline && typeWithNoEntryPoint(inline);
    if (missing) return [{ node: first, type: missing, unrunnable: true }];
    names = readableReturnedNames(def);
    complete = !!amdReturnedNames(def);
    declared = classify(root).declaredType;
    reportOn = first;
  } else if (root.kind === "JS_MODULE") {
    const file = classify(root);
    if (!file.esScript) return [];
    if (namesExports(root) && !declaresOwn(root, "exports")) return [];
    const missing = esTypeWithNoEntryPoint(root);
    if (missing) {
      return [{ ...missing, node: esReportNode(root), unrunnable: true }];
    }
    names = esExportNames(root);
    // An export whose name cannot be read (a destructuring declaration, `export *`
    // from another module, `export =`) may hold an entry point, and with no name but
    // `default` there is none to check.
    if (!names?.length) return [];
    declared = file.declaredType;
    reportOn = esReportNode(root);
  }
  if (!names) return [];
  const problems = declared
    ? declaredProblems(declared.name, names, complete)
    : inferredProblems(names, complete);
  return problems.map((message) => ({
    message,
    node: reportOn,
    unrunnable: false,
  }));
}
