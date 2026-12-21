// ES matrix (#271): a re-export of a 2.1-only module is not read by the 2.1-only rules.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';
export * from 'N/llm';

export const onRequest = () => runtime.getCurrentScript();
