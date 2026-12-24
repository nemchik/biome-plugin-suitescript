/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Not reported: `api` gets the members of the returned object.
define([], () => {
	const api = {};
	const handlers = {
		get(params, options) {
			return options;
		},
		post(body) {
			return api.get(body, { a: 1 });
		},
	};
	Object.assign(api, handlers);
	return handlers;
});
