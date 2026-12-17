/**
 * Shared helpers.
 * @NApiVersion 2.x
 */
define(['N/search'], function (search) {
	var LIMIT = 10;
	return { find: () => search.lookupFields({ type: 'customer', id: LIMIT, columns: ['entityid'] }) };
});
