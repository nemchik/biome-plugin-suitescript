// ES matrix (#271): TypeScript's `export =` replaces the exports: not reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

const onRequest = () => runtime.getCurrentScript();

export = { onRequest };
