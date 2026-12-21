// ES matrix (#271): a tagged Suitelet that exports nothing.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

function onRequest() {
	return runtime.getCurrentScript();
}
onRequest.loaded = true;
