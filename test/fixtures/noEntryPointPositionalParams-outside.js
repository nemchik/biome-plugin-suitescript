/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Not reported: the module does not return this helper, which only has an entry point's name (#385).
function get(url, options) {
	return [url, options];
}
// Reported: the module returns it.
function put(body, options) {
	return [body, options];
}
define([], () => {
	const post = (body) => get(body.url);
	return { post, put };
});
