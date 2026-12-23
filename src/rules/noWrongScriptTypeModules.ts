import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { classify } from "../lib/classify.ts";
import {
  misplacedModule,
  sideOf,
  unsupportedModule,
} from "../lib/module-script-types.ts";

// Tier 3, Oracle help, SuiteScript 2.1 Modules (chapter_4220488571): a module in a script type
// that does not support it causes "an execution error". Loading one is not always that error
// (C-055, 2026.2): N/currentRecord and N/ui/dialog load with require() in a RESTlet, a Suitelet,
// a Scheduled and a Map/Reduce script (getInputData), where N/portlet did not in
// the account tested (docs/verification/results/server-promise-members.md, server-promise-members-suitelet.md,
// server-promise-members-scheduled.md, server-promise-members-mapreduce.md), and in a RESTlet
// currentRecord.get() returns undefined and does not throw (server-promises-other-modules.md).
// With valid options, N/ui/dialog's methods do not throw there either: they show nothing and return at once, not a
// Promise, and confirm() returns true (server-dialog-calls.md). So `error`: the code silently
// does the wrong thing (ADR 0013).
// Unverified: a client-only module as a define() dependency or in the other server script
// types, a server-only module in a client script, any
// module in a custom tool (Oracle and the SAFE guide disagree on N/http and N/https, C-053),
// and a custom module in a bundle installation script. For custom tools the rule follows the
// SAFE guide (Tier 1, pitfall 83) and, for N/llm, Oracle's page (article_1185045525).
// The type is the declared @NScriptType, or, in a file without a valid one, the type the returned entry
// points imply, so untagged libraries and uninferable modules are never flagged.
// The lists follow Oracle's "Supported Script Types" table, except N/ui/message,
// which the table marks client-only but which server scripts load to build the
// message that Form.addPageInitMessage shows (see module-script-types.ts). It loads in the four
// script types above; that a message made there shows is unverified.
export const noWrongScriptTypeModules = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node) {
    const deps = dependencies(node);
    if (deps.length === 0) return;
    const types = classify(node).scriptTypes;
    if (!types) return;
    const side = sideOf(types);
    const single = types.length === 1 ? types[0]?.name : undefined;
    for (const { name, nameNode } of deps) {
      const message =
        name &&
        ((side && misplacedModule(side, name)) ||
          (single && unsupportedModule(single, name)));
      if (message && nameNode) registerDiagnostic(nameNode, "error", message);
    }
  },
});
