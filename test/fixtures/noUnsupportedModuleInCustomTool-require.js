// A module loaded with require() in a tool was not tested, so neither rule reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define([], () => ({
  lookup: async () => {
    require(["N/llm"], (llm) => llm.generateText({ prompt: "Hello" }));
    return typeof require("N/sftp").createConnection;
  },
}));
