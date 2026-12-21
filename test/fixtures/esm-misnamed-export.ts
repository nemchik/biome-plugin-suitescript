// ES matrix (#271): an entry point exported under the wrong name. NetSuite refuses the
// record (docs/verification/results/compiled-entry-point-shapes.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

export function handleRequest() {
	return runtime.getCurrentScript();
}
