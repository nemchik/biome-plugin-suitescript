// An arrow function in a 2.0 client script: no client script record was tested, so this
// is noModernSyntaxInSuiteScript20's, not noSuiteScript20SyntaxError's.
/**
 * @NApiVersion 2.0
 * @NScriptType ClientScript
 */
define([], function () {
	var pageInit = (context) => context;
	return { pageInit: pageInit };
});
