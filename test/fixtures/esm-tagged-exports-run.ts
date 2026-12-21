// ES matrix (#271): exported declarations whose initializers run at module scope, and
// a static class field, which runs when the class is defined.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as record from 'N/record';
import * as search from 'N/search';

export const rec = record.load({ type: 'salesorder', id: 1 });

export class Cache {
	static customer = search.lookupFields({ type: 'customer', id: 1, columns: ['email'] });
	value = search.lookupFields({ type: 'customer', id: 2, columns: ['email'] });
}

export function onRequest() {
	return [rec, Cache];
}
