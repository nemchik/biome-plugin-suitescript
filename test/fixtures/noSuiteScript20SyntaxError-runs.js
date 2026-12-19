// A 2.0 Suitelet with syntax Rhino parses (docs/verification/results/unrunnable-entry-scripts.md):
// array destructuring and destructuring assignment run, and import() and import.meta
// fail only when their line runs. So none of them is noSuiteScript20SyntaxError's, and
// noModernSyntaxInSuiteScript20 reports only import() and import.meta.
/**
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define([], function () {
	function onRequest(context) {
		var [a] = [1];
		var b;
		[b] = [2];
		if (a > b) {
			var c = import('N/runtime');
			var d = import.meta;
		}
	}
	return { onRequest: onRequest };
});
