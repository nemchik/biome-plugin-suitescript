// N/llm in a 2.x client script: N/llm is server-only, so this is
// noSuiteScript21OnlyModule's (and noWrongScriptTypeModules'), not
// noSuiteScript21OnlyDependency's.
/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 */
define(['N/llm'], function (llm) {
	return { pageInit: function () {} };
});
