// ES matrix (#271): the global log at the module scope of a tagged ES module.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

log.error('loading', runtime.getCurrentScript().id);

export function onRequest() {}
