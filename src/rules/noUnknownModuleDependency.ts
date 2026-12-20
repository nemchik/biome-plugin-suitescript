import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { isFirstDefine } from "../lib/script-side.ts";
import { unknownModules } from "../lib/unknown-modules.ts";

// The part of noInvalidModules that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 2: `N/types` is a module only the type definitions declare. Verified (2026.2):
// with `N/types` or an `N/` module that does not exist as a `define` dependency,
// NetSuite refuses a Suitelet's script record (MODULE_DOES_NOT_EXIST), and a library
// throws MODULE_DOES_NOT_EXIST every time it loads, before its factory runs
// (docs/verification/results/unrunnable-entry-scripts.md,
// library-load-tags-and-modules.md), and a 2.1 client script with `N/bogus` as a
// dependency was refused the same way. So it is reported in any file, in its first
// `define`, which NetSuite runs. Only made-up names were tried, so "does not exist" rests
// on an assumption: the known list (src/lib/modules.ts) is the modules the type
// definitions declare plus those Oracle's "SuiteScript 2.1 Modules" list documents
// (scripts/sync-modules.ts, checked 2026-12-20: Oracle lists none the typings lack). A
// real module missing from both is reported in error; the rule's page says to open an
// issue (ADR 0016, amendment "the known module list is assumed complete"). ES imports,
// `require` calls and a second `define` were not tested this way and stay with
// noInvalidModules.
//
// The type definitions also declare `N/plugins/glPlugin`, `N/plugins/fiConnectivityPlugin`
// and `N/plugins/fiParserPlugin`. Verified (2026.2,
// docs/verification/results/n-plugins-modules.md): each is refused with
// MODULE_DOES_NOT_EXIST in a Suitelet and in a library, like `N/types`, and a running
// 2.1 Custom GL Lines plug-in that lists `N/plugins/glPlugin` fails to load the same
// way (the transaction save is refused). So they are reported in every file, plug-ins
// included (ADR 0016: a failure verified for one server type counts for all; the FI
// Connectivity and FI Parser plug-ins were not run). Feature dependence was ruled out:
// Custom GL Lines and Server SuiteScript were enabled.
export const noUnknownModuleDependency = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!isFirstDefine(node)) return;
    for (const { nameNode, name, types } of unknownModules(
      dependencies(node),
    )) {
      if (types) {
        registerDiagnostic(
          nameNode,
          "error",
          `${name} exists only in the type definitions, so NetSuite cannot load this file. Reference its types with a JSDoc import() instead.`,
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
