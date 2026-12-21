import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { invalidModules } from "../lib/unknown-modules.ts";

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
// are type-only too: `require` throws MODULE_DOES_NOT_EXIST in a Suitelet, a library
// listing one fails to load, and so does a running Custom GL Lines plug-in listing
// `N/plugins/glPlugin` (docs/verification/results/n-plugins-modules.md).
// Split for `minimal` (#257): a `define` dependency that is `N/types` or an unknown
// `N/` module in the file's first `define` is noUnknownModuleDependency's. This rule keeps
// imports, `require` and a second `define` (not tested). The split is decided once, in
// src/lib/unknown-modules.ts.
export const noInvalidModules = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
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
