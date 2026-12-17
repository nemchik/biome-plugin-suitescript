/**
 * @NApiVersion 2.0
 * @NScriptType Restlet
 */
define(['N/record'], function (record) {
	function label(value) {
		return 'value: ' + value;
	}
	return {
		get: function (params) {
			return JSON.stringify({ name: params.name });
		},
		post: function (body) {
			if (!body) return 'flower';
			function inner() {
				return 'not an entry point';
			}
			return { name: inner() };
		},
		put: function (body) {
			return `put ${body.id}`;
		},
		delete: function (params) {
			return { deleted: label(params.id) };
		},
	};
});
