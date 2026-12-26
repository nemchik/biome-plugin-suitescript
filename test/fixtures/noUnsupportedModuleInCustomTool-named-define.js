// A define with a module id was not tested in a tool, so noWrongScriptTypeModules reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define("lookupTool", ["N/llm"], (llm) => ({ lookup: async () => typeof llm.generateText }));
