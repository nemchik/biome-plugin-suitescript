// ES matrix (#271): a tagged Suitelet in TypeScript calls a governed API through a
// namespace import at module scope, which its build puts in the define factory.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as record from 'N/record';

const rec = record.create({ type: 'salesorder' });

export function onRequest() {
	return rec;
}
