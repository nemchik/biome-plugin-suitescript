/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Not reported: the module returns another function under the helper's name.
function get(url, options) {
	return [url, options];
}
define([], () => {
	const doPost = (body) => body;
	function post(body, options) {
		return [body, options];
	}
	return { get: (params) => get(params.url), post: (body) => doPost(post(body)) };
});
