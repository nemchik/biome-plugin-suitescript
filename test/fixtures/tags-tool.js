// A custom tool loads N/http and N/https; N/llm and N/sftp are refused when it is called (C-053).
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define(["N/http", "N/https", "N/llm", "N/record", "N/sftp"], (http, https, llm, record, sftp) => ({
  lookup: async () => [http, https, llm, record, sftp].length,
}));
