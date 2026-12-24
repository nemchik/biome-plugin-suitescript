/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Not reported: the script calls a member by a name that is not spelled out.
define([], () => {
	const handlers = {
		get(params, options) {
			return options;
		},
		post(body) {
			return handlers[body.action](body, { a: 1 });
		},
	};
	return handlers;
});
