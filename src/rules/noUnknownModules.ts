import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { invalidModules } from "../lib/unknown-modules.ts";

// Unknown `N/...` modules are almost always typos; custom modules are fine. The
// `.js` name of a known module is a mistake too, but it is not reported here: it does not
// throw MODULE_DOES_NOT_EXIST, so it is noModuleExtensions' (docs/verification/results/require-n-module-js-extension.md).
//
// N/types is a module only the type definitions declare (Tier 2): it holds the
// `EntryPoints` namespace of entry point context types. A runtime load of it, as a
// define() or require() dependency, a plain import in a .js file, a side-effect
// `import "N/types"`, or a re-export (`export * from`, `export * as`, `export { X }
// from` without `type`, #270), is an error. `import type`, `export type` and imports
// or re-exports whose specifiers are all `type` (erased unless `verbatimModuleSyntax`
// is on) are not reported for it, nor is a JSDoc `import()`, a comment. A plain
// import with bindings in a .ts file is left to Biome's native useImportType (in Biome's
// recommended set, with a safe fix), which flags exactly the type-only case. Upstream
// issue 474 of the type definitions repository shows
// Babel 8 keeping a plain type-only import as a define() dependency. NetSuite fails
// to load N/types: `require` throws `MODULE_DOES_NOT_EXIST`
// (docs/verification/results/n-types-load.md).
// `N/plugins/glPlugin`, `N/plugins/fiConnectivityPlugin` and `N/plugins/fiParserPlugin`
// are type-only too: `require` throws MODULE_DOES_NOT_EXIST in a Suitelet, a library
// listing one fails to load, and so does a running Custom GL Lines plug-in listing
// `N/plugins/glPlugin` (docs/verification/results/n-plugins-modules.md).
// Split for `minimal` (#257): a `define` dependency that is `N/types` or an unknown
// `N/` module in the file's first `define`, or one an ES module's build lists as a
// dependency, is noUnknownModuleDependency's. This rule keeps `require`, a second
// `define` (not tested), and imports and re-exports the build may drop or that are not
// in a module NetSuite reads. The split is decided once, in
// src/lib/unknown-modules.ts.
export const noUnknownModules = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT", "JS_EXPORT"),
  run(node, context) {
    const kept = invalidModules(node, context.filePath).filter(
      (m) => !m.unrunnable,
    );
    // Unknown modules first, then type-only ones, as this rule always reported them.
    for (const { node: nameNode, name } of kept.filter((m) => !m.types)) {
      registerDiagnostic(
        nameNode,
        "error",
        `Invalid NetSuite module '${name}'.`,
      );
    }
    for (const { node: nameNode, name } of kept.filter((m) => m.types)) {
      registerDiagnostic(
        nameNode,
        "error",
        `${name} exists only in the type definitions, so NetSuite cannot load it. Reference its types with \`import type\` or a JSDoc import() instead.`,
      );
    }
  },
});
