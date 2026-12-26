// The factory is built by a call (docs/verification/results/define-list-any-factory.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const wrap = (callback) => callback;
define(["N/notReal", "N/currentRecord"], wrap((notReal, currentRecord) => ({
	onRequest: () => [notReal, currentRecord],
})));
