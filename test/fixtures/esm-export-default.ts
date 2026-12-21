// ES matrix (#271): `export default { onRequest }`. NetSuite does not unwrap the default
// export, in swc's or tsc's AMD output, and refuses the record
// (docs/verification/results/compiled-entry-point-shapes.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

function onRequest() {
	return runtime.getCurrentScript();
}

export default { onRequest };
