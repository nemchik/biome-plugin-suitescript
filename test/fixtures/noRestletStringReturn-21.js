/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define([], () => ({
	get: (params) => JSON.stringify(params),
	post(body) {
		return 'flower';
	},
}));
