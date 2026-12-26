// The factory is an object (docs/verification/results/define-list-any-factory.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/notReal", "N/currentRecord"], {
	onRequest: (context) => context.response.write("ok"),
});
