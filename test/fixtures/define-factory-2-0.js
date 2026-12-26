// A 2.1-only module beside a factory given by name in a 2.0 script (docs/verification/results/define-list-any-factory.md).
/**
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
function factory(llm) {
	return { onRequest: function () { return llm; } };
}
define(["N/llm"], factory);
