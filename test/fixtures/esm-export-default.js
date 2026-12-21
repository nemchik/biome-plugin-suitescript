// ES matrix (#271): `export default { onRequest }` in a JavaScript ES module.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

const onRequest = () => runtime.getCurrentScript();

export default { onRequest };
