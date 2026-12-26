/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define(["N/llm", "N/record", "N/sftp"], (llm, record, sftp) => ({
  lookup: async () => [llm, record, sftp].length,
}));
