// The factory is in parentheses (docs/verification/results/define-list-any-factory.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/notReal", "N/currentRecord"], (function (notReal, currentRecord) {
	return { onRequest: () => [notReal, currentRecord] };
}));
