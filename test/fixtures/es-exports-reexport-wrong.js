// A re-exported entry point is checked against the declared type, as a declared one is (#352).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import "N/runtime";
export { beforeLoad, onRequest } from "./impl";
