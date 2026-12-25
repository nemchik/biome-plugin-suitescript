/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Not reported: `this` in a function a wrapper gets, and in a getter, can be the returned object.
define(["./with-log"], (withLog) => ({
	delete(params, options) {
		return options;
	},
	get(params, options) {
		return options;
	},
	get removed() {
		return this.delete(1, { a: 1 });
	},
	post: withLog(function (body) {
		return this.get(body, { a: 1 });
	}),
}));
