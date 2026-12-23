// An entry point set on `exports`, the object NetSuite reads, beside a named export that is not
// one: noInvalidEntryPoints and requireEntryPoint have no finding (#352).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from "N/runtime";
exports.onRequest = () => runtime.envType;
export const helper = 1;
