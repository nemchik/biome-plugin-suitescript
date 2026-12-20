import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import type { Dependency } from "./define.ts";
import { MODULES } from "./modules.ts";

/** A module only the type definitions declare (Tier 2); NetSuite cannot load it. */
export const TYPES = "N/types";

/**
 * The plug-in modules only the type definitions declare (Tier 2). Verified (2026.2):
 * NetSuite has none of them in a Suitelet or a library (MODULE_DOES_NOT_EXIST,
 * docs/verification/results/n-plugins-modules.md). Whether a plug-in of the matching
 * type gets them is unverified (SDF creates a plug-in without evaluating its
 * dependencies, and none was run), so a file that declares one of PLUGIN_TYPES may
 * list them.
 */
export const PLUGIN_MODULES = new Set([
  "N/plugins/fiConnectivityPlugin",
  "N/plugins/fiParserPlugin",
  "N/plugins/glPlugin",
]);

/** The `@NScriptType` names (any case, C-041) whose files may list PLUGIN_MODULES. */
export const PLUGIN_TYPES = new Set([
  "CustomGLPlugin",
  "FiConnectivityPlugin",
  "FiParserPlugin",
]);

/** Whether `name` is a type-only module (`N/types` or one of PLUGIN_MODULES). */
export function isTypeOnlyModule(name: string | undefined): boolean {
  return !!name && (name === TYPES || PLUGIN_MODULES.has(name));
}

/** Reads the file's declared script type (canonical name), only when it is needed. */
export type ScriptTypeOf = () => string | undefined;

/**
 * Whether a file of the declared script type may load `name`: one of PLUGIN_MODULES
 * in a file that declares one of PLUGIN_TYPES.
 */
export function allowedInType(
  name: string,
  scriptType?: ScriptTypeOf,
): boolean {
  if (!PLUGIN_MODULES.has(name) || !scriptType) return false;
  const type = scriptType();
  return !!type && PLUGIN_TYPES.has(type);
}

/** An `N/` dependency NetSuite cannot load: a type-only module, or one that does not exist. */
export interface UnknownModule {
  nameNode: AnyJsAstNode;
  name: string;
  /** A type-only module: `N/types` or one of PLUGIN_MODULES. */
  types: boolean;
}

/**
 * The type-only and unknown `N/` modules among `deps`, leaving out PLUGIN_MODULES in a
 * file whose declared script type is one of PLUGIN_TYPES.
 */
export function unknownModules(
  deps: Dependency[],
  scriptType?: ScriptTypeOf,
): UnknownModule[] {
  const found: UnknownModule[] = [];
  for (const { nameNode, name } of deps) {
    if (!nameNode || !name?.startsWith("N/")) continue;
    if (allowedInType(name, scriptType)) continue;
    if (isTypeOnlyModule(name)) found.push({ name, nameNode, types: true });
    else if (!Object.hasOwn(MODULES, name)) {
      found.push({ name, nameNode, types: false });
    }
  }
  return found;
}

/** Where NetSuite may have `name`, for a type-only module's message: "" or " outside a ... plug-in". */
export function typeOnlyScope(name: string): string {
  return PLUGIN_MODULES.has(name)
    ? " outside a CustomGLPlugin, FiConnectivityPlugin or FiParserPlugin plug-in"
    : "";
}
