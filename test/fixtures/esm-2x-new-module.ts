// ES matrix (#271): a 2.x TypeScript Suitelet. A 2.1-only module bound by an import may
// be dropped by the compiler; a side-effect import is a dependency.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
import * as llm from 'N/llm';
import 'N/pgp';

export function onRequest() {
	return llm;
}
