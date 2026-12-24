import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { defineRule } from "../lib/file.ts";
import { MODULES } from "../lib/modules.ts";

// Conventional identifiers: N/record -> record, N/ui/serverWidget -> serverWidget.
// One leading underscore is accepted: Biome's fix for an unused parameter adds it
// (noUnusedFunctionParameters), and `N/record -> _record` still names the module.
// An `import type` is left alone: it does not name the loaded module, and beside a
// `define` its name can need to differ: `(record: typeof record)` refers to itself (TS2502).
// A preference (Tier 4): `warn`, in `strict`, with its reason in
// docs/adr/0019-preference-rules-say-why-they-exist.md.
export const preferMatchingModuleNames = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node) {
    for (const { name, param } of dependencies(node)) {
      const expected =
        name && Object.hasOwn(MODULES, name) ? MODULES[name] : undefined;
      if (
        expected &&
        param &&
        param.text !== expected &&
        param.text !== `_${expected}`
      ) {
        registerDiagnostic(
          param,
          "warning",
          `Identifier for ${name} should be '${expected}'.`,
        );
      }
    }
  },
});
