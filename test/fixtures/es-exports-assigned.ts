// tsc keeps an assignment to `exports`, the object NetSuite reads: the file has an entry
// point that no `export` names, so requireEntryPoint has no finding (#352).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import runtime = require("N/runtime");
exports.onRequest = () => runtime.envType;
