import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { invalidModules } from "../lib/unknown-modules.ts";

// The part of noUnknownModules that makes a file unrunnable, for `minimal` (ADR 0016).
// Tier 2: `N/types` is a module only the type definitions declare. Verified (2026.2):
// with `N/types` or an `N/` module that does not exist as a `define` dependency,
// NetSuite refuses a Suitelet's script record (MODULE_DOES_NOT_EXIST), and a library
// throws MODULE_DOES_NOT_EXIST every time it loads, before its factory runs
// (docs/verification/results/unrunnable-entry-scripts.md,
// library-load-tags-and-modules.md), and a 2.1 client script with `N/bogus` as a
// dependency was refused the same way. So it is reported in any file, in its first
// `define`, which NetSuite runs, whatever its factory is: a 2.1 Suitelet was refused the same
// way with the factory given by name, built by a call, in parentheses or an object
// (docs/verification/results/define-list-any-factory.md). Any other factory, a UMD wrapper's
// parameter included, another `@NApiVersion` or script type, and a library with one of these
// are inferred from that page (ADR 0016, amendment "one mechanism covers every case it
// reaches"): the list is loaded when that `define` runs, and a UMD wrapper runs it in NetSuite
// (docs/verification/results/umd-define-amd.md, a library that a RESTlet loads). Only
// made-up names were tried, so "does not exist" rests on an assumption: the known list
// (src/lib/modules.ts) is the modules the type definitions declare plus those Oracle's
// "SuiteScript 2.1 Modules" list documents (scripts/sync-modules.ts, checked 2026-12-20:
// Oracle lists none the typings lack). A real module missing from both is reported in error;
// the rule's page says to open an issue (ADR 0016, amendment "the known module list is
// assumed complete"). The `.js` name of a known module, such as `N/compress.js`, is not
// reported: NetSuite knows it, and a library that listed it loaded (verified,
// docs/verification/results/require-n-module-js-extension.md). It is noModuleExtensions'.
// `require` calls and a second `define` were not tested this way and stay with
// noUnknownModules.
// An ES module source with no `define` that is SuiteScript (`isSuiteScript`,
// src/lib/classify.ts) is reported for the modules its build lists as `define` dependencies:
// every value import and re-export in JavaScript but one with empty braces, which tsc
// 5.9.3 drops (#290), and in TypeScript a side-effect
// `import "N/types"` or an `export * from "N/types"`, which pass tsc and which swc
// 1.16.31 keeps as dependencies (#270, #271). A TypeScript import with bindings is left
// to noUnknownModules: a compiler drops it when they are used only as types.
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
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT", "JS_EXPORT"),
  run(node, context) {
    const instead =
      node.kind === "JS_CALL_EXPRESSION"
        ? "Reference its types with a JSDoc import() instead."
        : "Use import type or export type for its types instead.";
    for (const found of invalidModules(node, context.filePath)) {
      if (!found.unrunnable) continue;
      const { node: nameNode, name, types } = found;
      if (types) {
        registerDiagnostic(
          nameNode,
          "error",
          `${name} exists only in the type definitions, so NetSuite cannot load this file. ${instead}`,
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
