/**
 * @NApiVersion 2.x
 * @NScriptType Restlet
 */
define([], function () {
	return {
		post: function (body) {
			return JSON.stringify(body);
		},
	};
});
