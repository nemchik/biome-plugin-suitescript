// The list is loaded when the define runs, whatever the wrapper's parameter holds, and a UMD
// wrapper takes this branch in NetSuite (docs/verification/results/umd-define-amd.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
(function (root, factory) {
	if (typeof define === "function" && define.amd) {
		define(["N/notReal", "N/currentRecord"], factory);
	} else {
		root.notes = factory();
	}
})(this, function (notReal, currentRecord) {
	return { onRequest: () => [notReal, currentRecord] };
});
