// Only 2.1 tools were tested, so noWrongScriptTypeModules reports a 2.0 one.
/**
 * @NApiVersion 2.0
 * @NScriptType CustomTool
 */
define(["N/llm", "N/sftp"], function (llm, sftp) {
  return {
    lookup: function () {
      return [llm, sftp].length;
    },
  };
});
