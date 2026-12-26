// A factory given by name in a tool: the failure is inferred (docs/verification/results/define-list-any-factory.md).
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
function factory(llm) {
  return { lookup: async () => typeof llm.generateText };
}
define(["N/llm"], factory);
