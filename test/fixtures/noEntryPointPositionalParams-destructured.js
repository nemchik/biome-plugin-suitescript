/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// The script takes its entry points out of the returned object (#385).
define([], () => {
	const handlers = {
		// Reported: what is taken out gets one argument.
		delete(params, options) {
			return options;
		},
		// Not reported: called with two arguments under its own name.
		get(params, options) {
			return options;
		},
		post(body) {
			const { delete: remove, get } = handlers;
			return [remove(body), get(body, { a: 1 })];
		},
		// Not reported: called with two arguments under another name.
		put(body, options) {
			const { put: again } = handlers;
			return options || again(body, { a: 1 });
		},
	};
	return handlers;
});
