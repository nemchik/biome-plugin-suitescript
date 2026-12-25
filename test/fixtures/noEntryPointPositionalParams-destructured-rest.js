/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// The rest of a pattern, and a key the source does not spell out, can be any entry point.
define([], () => {
	const handlers = {
		get(params, options) {
			return options;
		},
		post(body) {
			const { post, ...others } = handlers;
			return [post === this.post, others.get(body, { a: 1 })];
		},
	};
	return handlers;
});
