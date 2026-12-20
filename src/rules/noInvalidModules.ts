import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { callArguments, stringValue } from "../lib/options.ts";
import { declaredType, isFirstDefine } from "../lib/script-side.ts";
import { isTypeScriptSource } from "../lib/typescript-source.ts";
import {
  allowedInType,
  isTypeOnlyModule,
  typeOnlyScope,
  unknownModules,
} from "../lib/unknown-modules.ts";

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
// `N/plugins/glPlugin`, `N/plugins/fiConnectivityPlugin` and `N/plugins/fiParserPlugin`
// are type-only too outside a plug-in of the matching kind: `require` throws
// MODULE_DOES_NOT_EXIST in a Suitelet, and a library listing one fails to load
// (docs/verification/results/n-plugins-modules.md). A file that declares
// `CustomGLPlugin`, `FiConnectivityPlugin` or `FiParserPlugin` may load them (unverified
// there; see noUnknownModuleDependency).
// Split for `minimal` (#257): a `define` dependency that is `N/types` or an unknown
// `N/` module in the file's first `define` is noUnknownModuleDependency's. This rule keeps
// imports, `require` and a second `define` (not tested).
export const noInvalidModules = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node, context) {
    const typesNodes: [AnyJsAstNode, string][] = [];
    const scriptType = () => declaredType(node)?.name;
    // The first define() call's dependencies are noUnknownModuleDependency's.
    const deps = isFirstDefine(node) ? [] : dependencies(node);
    for (const { nameNode, name, types } of unknownModules(deps, scriptType)) {
      if (types) {
        if (node.kind === "JS_IMPORT" && isTypeScriptSource(context.filePath)) {
          continue;
        }
        typesNodes.push([nameNode, name]);
      } else {
        registerDiagnostic(
          nameNode,
          "error",
          `Invalid NetSuite module '${name}'.`,
        );
      }
    }
    for (const nameNode of requireNames(node)) {
      const name = stringValue(nameNode);
      if (name && isTypeOnlyModule(name) && !allowedInType(name, scriptType)) {
        typesNodes.push([nameNode, name]);
      }
    }
    for (const [nameNode, name] of typesNodes) {
      registerDiagnostic(
        nameNode,
        "error",
        `${name} exists only in the type definitions, so NetSuite cannot load it${typeOnlyScope(name)}. Reference its types with \`import type\` or a JSDoc import() instead.`,
      );
    }
  },
});
