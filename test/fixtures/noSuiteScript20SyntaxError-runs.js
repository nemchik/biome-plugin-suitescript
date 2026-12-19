// A 2.0 Suitelet with syntax Rhino parses (docs/verification/results/unrunnable-entry-scripts.md):
// array patterns and object patterns written in full run, and import() and import.meta
// fail only when their line runs. So none of them is noSuiteScript20SyntaxError's.
// noModernSyntaxInSuiteScript20 reports import() and import.meta, and the default values
// in an object pattern and an array assignment pattern, which were not tested (4).
/**
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define([], function () {
	function onRequest(context) {
		var [a] = [1];
		var b;
		[b] = [2];
		var { a: e } = { a: 1 };
		({ a: e } = { a: 2 });
		var { a: f = 1 } = {};
		[b = 1] = [];
		if (a > b) {
			var c = import('N/runtime');
			var d = import.meta;
		}
		return [e, f];
	}
	return { onRequest: onRequest };
});
