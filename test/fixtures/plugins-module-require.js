// require of N/plugins/fiParserPlugin in a Suitelet throws MODULE_DOES_NOT_EXIST
// (docs/verification/results/n-plugins-modules.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
  onRequest(context) {
    const parser = require("N/plugins/fiParserPlugin");
    context.response.write(typeof parser);
  },
}));
