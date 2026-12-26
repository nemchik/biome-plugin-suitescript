/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/llm", "N/sftp"], (llm, sftp) => ({
  onRequest(context) {
    context.response.write(String([llm, sftp].length));
  },
}));
