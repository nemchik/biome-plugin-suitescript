import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { dependencies } from "./biome-modules.ts";
import { classify } from "./classify.ts";
import type { Dependency } from "./define.ts";
import { MODULES } from "./modules.ts";
import { callArguments, stringValue } from "./options.ts";
import type { SplitFinding } from "./split.ts";
import { isTypeScriptSource } from "./typescript-source.ts";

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
function isTypeOnlyModule(name: string | undefined): boolean {
  return !!name && (name === TYPES || PLUGIN_MODULES.has(name));
}

/**
 * An `N/` module NetSuite cannot load, a type-only module or one that does not exist:
 * noInvalidModules', or noUnknownModuleDependency's when unrunnable.
 */
export interface InvalidModule extends SplitFinding {
  node: AnyJsAstNode;
  name: string;
  /** A type-only module: `N/types` or one of PLUGIN_MODULES. */
  types: boolean;
}

/** The type-only and unknown `N/` modules among `deps`. */
function unknownModules(
  deps: Dependency[],
  unrunnable: boolean,
): InvalidModule[] {
  const found: InvalidModule[] = [];
  for (const { nameNode, name } of deps) {
    if (!nameNode || !name?.startsWith("N/")) continue;
    if (isTypeOnlyModule(name)) {
      found.push({ name, node: nameNode, types: true, unrunnable });
    } else if (!Object.hasOwn(MODULES, name)) {
      found.push({ name, node: nameNode, types: false, unrunnable });
    }
  }
  return found;
}

/** The module name literals a `require('x')` or `require(['x', ...], cb)` call loads. */
function requireNames(node: AnyJsAstNode): AnyJsAstNode[] {
  if (node.kind !== "JS_CALL_EXPRESSION" || node.callee?.text !== "require") {
    return [];
  }
  const first = callArguments(node)[0];
  if (!first) return [];
  return first.kind === "JS_ARRAY_EXPRESSION"
    ? [...(first.children()[0]?.children() ?? [])]
    : [first];
}

/**
 * The `N/` modules NetSuite cannot load that a `define()`, `require()` or `import`
 * names, in source order. Unrunnable: a type-only or unknown dependency of the file's
 * first `define`, in any file: NetSuite refuses the script record, and a library throws
 * every time it loads (docs/verification/results/unrunnable-entry-scripts.md,
 * library-load-tags-and-modules.md, n-plugins-modules.md). Not: imports, `require`
 * (only a type-only module is reported there) and a second `define`, which were not
 * tested this way. A type-only module in an import of a TypeScript source is left to
 * Biome's useImportType.
 */
export function invalidModules(
  node: AnyJsAstNode,
  filePath: string,
): InvalidModule[] {
  if (classify(node).firstDefine)
    return unknownModules(dependencies(node), true);
  const found = unknownModules(dependencies(node), false).filter(
    (m) =>
      !(m.types && node.kind === "JS_IMPORT" && isTypeScriptSource(filePath)),
  );
  for (const nameNode of requireNames(node)) {
    const name = stringValue(nameNode);
    if (name && isTypeOnlyModule(name)) {
      found.push({ name, node: nameNode, types: true, unrunnable: false });
    }
  }
  return found;
}
