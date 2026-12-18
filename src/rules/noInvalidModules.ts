import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { stringValue } from "../lib/define.ts";
import { MODULES } from "../lib/modules.ts";
import { callArguments } from "../lib/options.ts";

const TYPES = "N/types";
const TYPESCRIPT = /\.[cm]?tsx?$/;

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

// Unknown `N/...` modules are almost always typos; custom modules are fine.
//
// N/types is a module only the type definitions declare (Tier 2): it holds the
// `EntryPoints` namespace of entry point context types. A runtime load of it, as a define() or require() dependency or
// a plain import in a .js file, is an error. `import type` and imports whose
// specifiers are all `type` are erased, and a JSDoc `import()` is a comment, so
// none of them is seen. A plain import in a .ts file is left to Biome's native
// useImportType (in Biome's recommended set, with a safe fix), which flags exactly
// the type-only case. Upstream issue 474 of the type definitions repository shows
// Babel 8 keeping a plain type-only import as a define() dependency. NetSuite fails
// to load N/types: `require` throws `MODULE_DOES_NOT_EXIST`
// (docs/verification/results/n-types-load.md).
export const noInvalidModules = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node, context) {
    const typesNodes: AnyJsAstNode[] = [];
    for (const { nameNode, name } of dependencies(node)) {
      if (!nameNode || !name?.startsWith("N/")) continue;
      if (name === TYPES) {
        if (node.kind === "JS_IMPORT" && TYPESCRIPT.test(context.filePath)) {
          continue;
        }
        typesNodes.push(nameNode);
      } else if (!Object.hasOwn(MODULES, name)) {
        registerDiagnostic(
          nameNode,
          "error",
          `Invalid NetSuite module '${name}'.`,
        );
      }
    }
    for (const nameNode of requireNames(node)) {
      if (stringValue(nameNode) === TYPES) typesNodes.push(nameNode);
    }
    for (const nameNode of typesNodes) {
      registerDiagnostic(
        nameNode,
        "error",
        "N/types exists only in the type definitions, so NetSuite cannot load it. Reference its types with `import type` or a JSDoc import() instead.",
      );
    }
  },
});
