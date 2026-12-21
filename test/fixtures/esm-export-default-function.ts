// ES matrix (#271): a default-exported function named like the entry point is still
// only `default` on `exports`, which NetSuite does not read.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

export default function onRequest() {
	return runtime.getCurrentScript();
}
