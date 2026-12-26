import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { calledName } from "./ast.ts";
import {
  dependencies,
  isCompiledDependency,
  moduleSource,
} from "./biome-modules.ts";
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
 * The name without `.js` of a built-in module named with it (`N/file` for `N/file.js`);
 * undefined for any other name. The `.js` name is noModuleExtensions' and not an unknown
 * module: for eleven modules it did not throw MODULE_DOES_NOT_EXIST, and
 * `N/doesnotexist.js` did (verified 2026.2,
 * docs/verification/results/require-n-module-js-extension.md; inferred for the others).
 */
export function builtInNamedWithJs(name: string): string | undefined {
  if (!name.endsWith(".js")) return undefined;
  const plain = name.slice(0, -".js".length);
  return Object.hasOwn(MODULES, plain) && !isTypeOnlyModule(plain)
    ? plain
    : undefined;
}

/**
 * An `N/` module NetSuite cannot load, a type-only module or one that does not exist:
 * noUnknownModules', or noUnknownModuleDependency's when unrunnable.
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
    } else if (!Object.hasOwn(MODULES, name) && !builtInNamedWithJs(name)) {
      found.push({ name, node: nameNode, types: false, unrunnable });
    }
  }
  return found;
}

/** Whether a call is named `define` or `require`. */
function namesModules(call: JsCallExpression): boolean {
  const name = calledName(call);
  return name === "define" || name === "require";
}

/** The module name literals a `require('x')` or `require(['x', ...], cb)` call loads. */
function requireNames(node: AnyJsAstNode): AnyJsAstNode[] {
  if (node.kind !== "JS_CALL_EXPRESSION" || calledName(node) !== "require") {
    return [];
  }
  const first = callArguments(node)[0];
  if (!first) return [];
  return first.kind === "JS_ARRAY_EXPRESSION"
    ? [...(first.children()[0]?.children() ?? [])]
    : [first];
}

/**
 * The type-only and unknown `N/` modules an ES `import` or `export ... from` names.
 * Unrunnable in an ES module NetSuite reads (`esScript`) when its build lists the module
 * as a `define` dependency (isCompiledDependency): the same dependency the first
 * `define` would list. In a TypeScript source that is only a side-effect import or an
 * `export *`; an import with bindings may be dropped by the compiler when they are used
 * only as types, so it is kept, and one of a type-only module is left to Biome's
 * useImportType, which flags exactly that case. `import type`, `export type` and
 * specifiers that are each `type` load nothing (the last unless `verbatimModuleSyntax`
 * is on): a type-only module there is not reported (#270). An unknown name is, since the
 * name itself is wrong.
 */
function esInvalidModules(
  item: AnyJsAstNode,
  filePath: string,
): InvalidModule[] {
  const source = moduleSource(item);
  if (!source) return [];
  const typescript = isTypeScriptSource(filePath);
  const unrunnable =
    classify(item).esScript && isCompiledDependency(source, typescript);
  const imported = item.kind === "JS_IMPORT";
  return unknownModules([{ ...source, param: undefined }], unrunnable).filter(
    (m) =>
      // An ambient block emits no code, so a type-only module is fine there (#290).
      !(m.types && (source.typeOnly || source.ambient)) &&
      !(m.types && imported && typescript && !source.alwaysKept),
  );
}

/**
 * The `N/` modules NetSuite cannot load that a `define()`, `require()`, `import` or
 * `export ... from` names, in source order. Unrunnable: a type-only or unknown
 * dependency of the file's first `define`, in any file: NetSuite refuses the script
 * record, and a library throws every time it loads
 * (docs/verification/results/unrunnable-entry-scripts.md,
 * library-load-tags-and-modules.md, n-plugins-modules.md), whatever the factory is
 * (define-list-any-factory.md, a 2.1 Suitelet); and the same dependency of
 * an ES module's build (esInvalidModules). Not: `require` (only a type-only module is
 * reported there) and a second `define`, which were not tested this way.
 */
export function invalidModules(
  node: AnyJsAstNode,
  filePath: string,
): InvalidModule[] {
  // Only these calls name modules, and what a file is takes longer to ask.
  if (node.kind === "JS_CALL_EXPRESSION" && !namesModules(node)) return [];
  if (classify(node).firstDefine)
    return unknownModules(dependencies(node), true);
  if (node.kind === "JS_IMPORT" || node.kind === "JS_EXPORT") {
    return esInvalidModules(node, filePath);
  }
  const found = unknownModules(dependencies(node), false);
  for (const nameNode of requireNames(node)) {
    const name = stringValue(nameNode);
    if (name && isTypeOnlyModule(name)) {
      found.push({ name, node: nameNode, types: true, unrunnable: false });
    }
  }
  return found;
}
