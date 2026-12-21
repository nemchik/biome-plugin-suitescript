// ES matrix (#271): a governed call through a default import of an N/ module. What the
// binding holds depends on the build (interop or not), unverified, so it is not read.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import search from 'N/search';

const found = search.lookupFields({ type: 'customer', id: 1, columns: ['email'] });

export function onRequest() {
	return found;
}
