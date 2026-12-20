import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { declaredType, isFirstDefine } from "../lib/script-side.ts";
import { typeOnlyScope, unknownModules } from "../lib/unknown-modules.ts";

// The part of noInvalidModules that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 2: `N/types` is a module only the type definitions declare. Verified (2026.2):
// with `N/types` or an `N/` module that does not exist as a `define` dependency,
// NetSuite refuses a Suitelet's script record (MODULE_DOES_NOT_EXIST), and a library
// throws MODULE_DOES_NOT_EXIST every time it loads, before its factory runs
// (docs/verification/results/unrunnable-entry-scripts.md,
// library-load-tags-and-modules.md), and a 2.1 client script with `N/bogus` as a
// dependency was refused the same way. So it is reported in any file, in its first
// `define`, which NetSuite runs. ES imports, `require` calls and a second
// `define` were not tested this way and stay with noInvalidModules.
//
// The type definitions also declare `N/plugins/glPlugin`, `N/plugins/fiConnectivityPlugin`
// and `N/plugins/fiParserPlugin`. Verified (2026.2,
// docs/verification/results/n-plugins-modules.md): each is refused with
// MODULE_DOES_NOT_EXIST in a Suitelet (so in every server entry script, ADR 0016) and
// in a library, like `N/types`, so they are reported with its message. A file that
// declares `CustomGLPlugin`, `FiConnectivityPlugin` or `FiParserPlugin` (any case,
// C-041) is not reported for them: SDF creates such a plug-in without evaluating its
// dependencies and none was run, so a failure there is unverified, and the type
// definitions, the only source, say the modules exist. Any other unknown module,
// `N/plugins/bogus` included, is reported in a plug-in too.
export const noUnknownModuleDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!isFirstDefine(node)) return;
    for (const { nameNode, name, types } of unknownModules(
      dependencies(node),
      () => declaredType(node)?.name,
    )) {
      if (types) {
        registerDiagnostic(
          nameNode,
          "error",
          `${name} exists only in the type definitions, so NetSuite cannot load this file${typeOnlyScope(name)}. Reference its types with a JSDoc import() instead.`,
        );
      } else {
        registerDiagnostic(
          nameNode,
          "error",
          `NetSuite has no module '${name}', so it cannot load this file.`,
        );
      }
    }
  },
});
