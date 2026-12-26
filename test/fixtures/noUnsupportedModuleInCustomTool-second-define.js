// NetSuite runs the first define, so noWrongScriptTypeModules reports the second one.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define(["N/llm"], (llm) => ({ lookup: async () => typeof llm.generateText }));
define(["N/sftp"], (sftp) => ({ other: async () => typeof sftp.createConnection }));
