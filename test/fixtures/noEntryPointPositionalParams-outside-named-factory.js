/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Not reported: the factory, given by its name, does not return this helper.
function get(url, options) {
	return [url, options];
}
function factory() {
	const post = (body) => get(body.url);
	return { post };
}
define([], factory);
