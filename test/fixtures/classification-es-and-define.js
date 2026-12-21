// ES syntax that imports N/ and exports onRequest, plus a define returning no entry
// point. The first define wins, so every rule reads the file as a library.
/**
 * @NApiVersion 2.1
 */
import search from 'N/search';

export function onRequest(context) {
	context.response.write(search.Type.CUSTOMER);
}

define(['N/record'], (record) => {
	const created = record.create({ type: 'customer' });
	return { created };
});
