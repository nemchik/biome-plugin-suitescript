import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import type { Dependency } from "./define.ts";
import { MODULES } from "./modules.ts";

/** A module only the type definitions declare (Tier 2); NetSuite cannot load it. */
export const TYPES = "N/types";

/** An `N/` dependency NetSuite cannot load: `N/types`, or a module that does not exist. */
export interface UnknownModule {
  nameNode: AnyJsAstNode;
  name: string;
  types: boolean;
}

/** The `N/types` and unknown `N/` modules among `deps`. */
export function unknownModules(deps: Dependency[]): UnknownModule[] {
  const found: UnknownModule[] = [];
  for (const { nameNode, name } of deps) {
    if (!nameNode || !name?.startsWith("N/")) continue;
    if (name === TYPES) found.push({ name, nameNode, types: true });
    else if (!Object.hasOwn(MODULES, name)) {
      found.push({ name, nameNode, types: false });
    }
  }
  return found;
}
