// N/http and N/https load in a custom tool (C-053).
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define(["N/http", "N/https"], (http, https) => ({
  lookup: async () => [http, https].length,
}));
