import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { wrongScriptTypeModules } from "../lib/wrong-script-type-modules.ts";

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
// types, and a custom module in a bundle installation script. A server-only module in a
// 2.1 client script is refused, except N/error, N/dataset and N/workbook, which load
// there (client-script-server-modules.md).
// Custom tools (C-053, verified 2026.2, docs/verification/results/custom-tool-modules.md): a tool
// whose define() lists N/llm or N/sftp deploys, and calling it fails with "Couldn't load modules in
// the custom tool script because it uses unsupported modules." Oracle's page (article_1185045525)
// names the same two. noUnsupportedModuleInCustomTool, split from this rule for `minimal`, reports
// those. This rule keeps the shapes that were not tested: the two modules in a file tagged other
// than 2.1, in a list held in a variable, in a define() that has a module id, is not the first or
// is not a top-level statement, in a file with both a define() and an import or export, or in an
// import a compiler may drop. That those fail too is unverified, inferred from
// custom-tool-modules.md, and so is a client-only module in a tool.
// Neither rule reports a module that require() loads in a tool: that it is refused is unverified.
// N/http and N/https load, so they are not reported, although the SAFE guide (Tier 1, pitfall 83)
// lists them. Not tested: sending a request.
// A list written in the define() call counts whatever the factory is: a 2.1 Suitelet with a
// missing module was refused with each form of factory tried, so NetSuite loads the list all the
// same (docs/verification/results/define-list-any-factory.md). For other versions and script
// types, and for a module that exists, that is inferred from the same page (ADR 0016, amendment
// "one mechanism covers every case it reaches").
// The type is the declared @NScriptType, or, in a file without a valid one, the type the returned entry
// points imply, so untagged libraries and uninferable modules are never flagged.
// The lists follow Oracle's "Supported Script Types" table, except N/ui/message,
// which the table marks client-only but which server scripts load to build the
// message that Form.addPageInitMessage shows (see module-script-types.ts). It loads in the four
// script types above; that a message made there shows is unverified.
export const noWrongScriptTypeModules = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node, context) {
    for (const found of wrongScriptTypeModules(node, context.filePath)) {
      if (found.unrunnable) continue;
      registerDiagnostic(found.node, "error", found.message);
    }
  },
});
