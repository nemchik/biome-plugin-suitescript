// ES matrix (#271): a JavaScript ES module whose only export is misnamed, renamed in an
// export list.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

const handle = () => runtime.getCurrentScript();

export { handle as handleRequest };
