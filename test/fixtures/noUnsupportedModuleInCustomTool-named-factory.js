// A named factory in a tool was not tested, so neither rule reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
function factory(llm) {
  return { lookup: async () => typeof llm.generateText };
}
define(["N/llm"], factory);
