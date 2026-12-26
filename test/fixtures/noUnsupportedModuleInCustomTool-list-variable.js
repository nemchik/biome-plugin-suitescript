// A list held in a variable was not tested, so noWrongScriptTypeModules reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
const modules = ["N/llm", "N/sftp"];
define(modules, (llm, sftp) => ({
  lookup: async () => [llm, sftp].length,
}));
