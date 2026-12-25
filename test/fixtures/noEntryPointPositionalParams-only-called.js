/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Not reported: the returned names cannot be read, but the script only calls the helper.
function get(url, options) {
	return [url, options];
}
define([], () => {
	const post = (body) => get(body.url);
	return Object.freeze({ post });
});
