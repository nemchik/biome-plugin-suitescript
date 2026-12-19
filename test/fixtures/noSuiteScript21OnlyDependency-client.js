// N/llm in a 2.x client script: no client script record was tested, so this is
// noSuiteScript21OnlyModule's, not noSuiteScript21OnlyDependency's.
/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 */
define(['N/llm'], function (llm) {
	return { pageInit: function () {} };
});
