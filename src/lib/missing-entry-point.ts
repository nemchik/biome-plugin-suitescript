import type { JsCallExpression } from "@biomejs/runtime/plugin";
import { parseDefine } from "./define.ts";
import { amdReturnedNames, mayExportEntryPoints } from "./entry-points.ts";
import { declaredType, isFirstDefine } from "./script-side.ts";
import type { ScriptType } from "./script-types.ts";

/**
 * The declared script type when a `define()` call's module returns none of its entry
 * points: NetSuite refuses such a script record ("SuiteScript 2.1 entry point scripts
 * must implement one script type function.", verified 2026.2 for a client script and an
 * EventSubscriber: docs/verification/results/client-recalc-entry-point.md,
 * nscripttype-value-case.md). Undefined when the names cannot be read statically, and
 * for any `define()` but the file's first, the only one NetSuite runs, and for a module
 * that may set its entry points on `exports` or `module.exports`.
 */
export function typeWithNoEntryPoint(
  call: JsCallExpression,
): ScriptType | undefined {
  const def = parseDefine(call);
  if (!def || !isFirstDefine(call) || mayExportEntryPoints(def))
    return undefined;
  const declared = declaredType(call);
  if (!declared || declared.entryPoints.length === 0) return undefined;
  const names = amdReturnedNames(def);
  if (!names) return undefined;
  return names.some((n) => declared.entryPoints.includes(n))
    ? undefined
    : declared;
}
