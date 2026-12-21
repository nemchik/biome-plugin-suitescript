// ES matrix (#271): a 2.x JavaScript ES module Suitelet that imports a 2.1-only module.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
import * as llm from 'N/llm';

export function onRequest() {
	return llm;
}
