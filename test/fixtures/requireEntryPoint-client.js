// requireEntryPoint: a client script that returns only SuiteScript 1.0's recalc, no client
// entry point. NetSuite refuses its script record
// (docs/verification/results/client-recalc-entry-point.md).
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => ({
	recalc(context) {},
}));
