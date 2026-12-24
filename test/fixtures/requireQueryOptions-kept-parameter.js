/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: `q` is still N/query.
define(["N/query"], function (q) {
	var q = q || {};
	function onRequest() {
		q.create({ type: "customer" }).createColumn({});
	}
	return { onRequest: onRequest };
});
