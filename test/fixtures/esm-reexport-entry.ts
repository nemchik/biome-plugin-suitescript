// ES matrix (#271): the entry point re-exported by name from another module, renamed.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import 'N/runtime';
export { handle as onRequest } from './impl';
