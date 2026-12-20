// noAmdNameInScript: a named define in a Suitelet. NetSuite refuses its script record
// (docs/verification/results/amd-module-loading.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define("named", ["N/ui/serverWidget"], (serverWidget) => ({
	onRequest() {},
}));
