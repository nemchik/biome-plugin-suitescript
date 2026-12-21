// A Suitelet whose entry point is returned only by a define nested in the outer
// factory: NetSuite uses what the outer factory returns, nothing, and refuses the record
// (docs/verification/results/compiled-entry-point-shapes.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	define(['N/runtime'], (runtime) => {
		const onRequest = () => runtime.getCurrentScript();
		return { onRequest };
	});
});
