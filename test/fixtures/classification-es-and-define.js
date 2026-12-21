// An ES module that imports an N/ module and exports onRequest, and also calls define
// with a callback that returns no entry point.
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
