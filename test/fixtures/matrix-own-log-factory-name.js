// This `log` is the callback's own name, not NetSuite's (#346), so nothing is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["./logger"], function log(logger) {
	log.debug("not", "NetSuite's");
	const onRequest = () => {};
	return { onRequest };
});
