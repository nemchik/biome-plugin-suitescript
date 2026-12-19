// An arrow function in a 2.0 client script: NetSuite refused the script record
// (docs/verification/results/unrunnable-entry-scripts.md), so this is
// noSuiteScript20SyntaxError's.
/**
 * @NApiVersion 2.0
 * @NScriptType ClientScript
 */
define([], function () {
	var pageInit = (context) => context;
	return { pageInit: pageInit };
});
