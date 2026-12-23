// Matrix: a tagged RESTlet that returns its functions under other names. `get`, `post`, `put`
// and `delete` are the entry points, whatever each function is called. Tagged 2.x
// because noRestletStringReturn checks only 2.0 and 2.x.
/**
 * @NApiVersion 2.x
 * @NScriptType Restlet
 */
define(['N/record'], function (record) {
	function doGet(params, second) {
		return JSON.stringify(record.load({ type: 'customer', id: params.id }));
	}
	function doPost(body) {
		try {
			return { id: body.id };
		} catch (e) {
			return { stack: e.stack };
		}
	}
	function doPut() { /* empty */ }
	var doDelete = function () { /* empty */ };
	return { get: doGet, post: doPost, put: doPut, delete: doDelete };
});
