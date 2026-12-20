import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import type { Dependency } from "./define.ts";
import { MODULES } from "./modules.ts";

/** A module only the type definitions declare (Tier 2); NetSuite cannot load it. */
export const TYPES = "N/types";

/**
 * The plug-in modules only the type definitions declare (Tier 2). Verified (2026.2,
 * docs/verification/results/n-plugins-modules.md): NetSuite has none of them in a
 * Suitelet or a library (MODULE_DOES_NOT_EXIST), and a running Custom GL Lines plug-in
 * that lists `N/plugins/glPlugin` fails to load the same way, so they are reported in
 * every file (ADR 0016: a failure verified for one server type counts for all).
 */
export const PLUGIN_MODULES = new Set([
  "N/plugins/fiConnectivityPlugin",
  "N/plugins/fiParserPlugin",
  "N/plugins/glPlugin",
]);

/** Whether `name` is a type-only module (`N/types` or one of PLUGIN_MODULES). */
export function isTypeOnlyModule(name: string | undefined): boolean {
  return !!name && (name === TYPES || PLUGIN_MODULES.has(name));
}

/** An `N/` dependency NetSuite cannot load: a type-only module, or one that does not exist. */
export interface UnknownModule {
  nameNode: AnyJsAstNode;
  name: string;
  /** A type-only module: `N/types` or one of PLUGIN_MODULES. */
  types: boolean;
}

/** The type-only and unknown `N/` modules among `deps`. */
export function unknownModules(deps: Dependency[]): UnknownModule[] {
  const found: UnknownModule[] = [];
  for (const { nameNode, name } of deps) {
    if (!nameNode || !name?.startsWith("N/")) continue;
    if (isTypeOnlyModule(name)) found.push({ name, nameNode, types: true });
    else if (!Object.hasOwn(MODULES, name)) {
      found.push({ name, nameNode, types: false });
    }
  }
  return found;
}
