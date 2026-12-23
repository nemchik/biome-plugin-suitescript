// The file's own `exports` is not the object NetSuite reads: noInvalidEntryPoints reports that no
// entry point is exported. requireEntryPoint leaves it out, since it cannot tell the two apart
// everywhere (#352).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from "N/runtime";
const exports = {};
exports.onRequest = () => runtime.envType;
export const helper = exports;
