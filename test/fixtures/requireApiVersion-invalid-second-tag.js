/**
 * @NApiVersion 3.0
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
	onRequest(context) {
		context.response.write({ output: "ok" });
	},
}));
