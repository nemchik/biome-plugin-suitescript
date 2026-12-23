// The build's define lists no `module`, so `module.exports` sets no entry point NetSuite reads:
// requireEntryPoint reports the file (#352).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import runtime = require("N/runtime");
module.exports = { onRequest: () => runtime.envType };
