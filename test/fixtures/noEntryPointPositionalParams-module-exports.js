/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Not reported: the script calls it on `module.exports`.
define(["module"], (module) => {
	module.exports = {
		get(params, options) {
			return options;
		},
		post(body) {
			return module.exports.get(body, { a: 1 });
		},
	};
});
