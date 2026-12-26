// NetSuite loads the list whatever the factory is (docs/verification/results/define-list-any-factory.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function factory(notReal, currentRecord) {
	return { onRequest: () => [notReal, currentRecord] };
}
define(["N/notReal", "N/currentRecord"], factory);
