// ES matrix (#271, #290): every compiler keeps `export * from`, so its build lists the
// 2.1-only module as a `define` dependency.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';
export * from 'N/llm';

export const onRequest = () => runtime.getCurrentScript();
