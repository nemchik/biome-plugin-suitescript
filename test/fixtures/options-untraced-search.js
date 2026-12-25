/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: `s`, `alias` and `srch` hold N/search, whose createColumn takes a `name` (#384).
define(["N/search"], function (s) {
	var s = s || {};
	const alias = s;
	const column = (srch) => srch.createColumn({ name: "entity" });
	function onRequest(context) {
		s.createColumn({ name: "entity" });
		alias.createColumn({ name: "entity" });
		context.response.write({ output: String(column(s)) });
	}
	return { onRequest: onRequest };
});
