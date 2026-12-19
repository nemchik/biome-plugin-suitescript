import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { MODULES } from "../lib/modules.ts";

// The part of noInvalidModules that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 2: `N/types` is a module only the type definitions declare. Verified (2026.2):
// with `N/types` or an `N/` module that does not exist as a `define` dependency,
// NetSuite refuses a Suitelet's script record (MODULE_DOES_NOT_EXIST), and a library
// throws MODULE_DOES_NOT_EXIST every time it loads, before its factory runs
// (docs/verification/results/unrunnable-entry-scripts.md,
// library-load-tags-and-modules.md). So it is reported in any file. ES imports and
// `require` calls were not tested this way and stay with noInvalidModules.
export const noUnknownModuleDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    for (const { nameNode, name } of dependencies(node)) {
      if (!nameNode || !name?.startsWith("N/")) continue;
      if (name === "N/types") {
        registerDiagnostic(
          nameNode,
          "error",
          "N/types exists only in the type definitions, so NetSuite cannot load this file. Reference its types with a JSDoc import() instead.",
        );
      } else if (!Object.hasOwn(MODULES, name)) {
        registerDiagnostic(
          nameNode,
          "error",
          `NetSuite has no module '${name}', so it cannot load this file.`,
        );
      }
    }
  },
});
