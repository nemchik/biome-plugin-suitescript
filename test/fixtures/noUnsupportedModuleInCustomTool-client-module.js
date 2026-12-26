// What a client-only module does in a tool was not tested, so noWrongScriptTypeModules reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define([
  "N/currentRecord",
  "N/llm",
], (currentRecord, llm) => ({
  lookup: async () => [currentRecord, llm].length,
}));
