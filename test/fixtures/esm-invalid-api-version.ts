// ES matrix (#271): the tag rules read a TypeScript source as they read JavaScript.
/**
 * @NApiVersion 3.0
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

export const onRequest = () => runtime.getCurrentScript();
