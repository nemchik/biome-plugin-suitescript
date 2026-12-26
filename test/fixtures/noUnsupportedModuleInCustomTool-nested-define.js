// A define that may not run was not tested, so noWrongScriptTypeModules reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
if (typeof define === "function") {
  define(["N/llm"], (llm) => ({ lookup: async () => typeof llm.generateText }));
}
