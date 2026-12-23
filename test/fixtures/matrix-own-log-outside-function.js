// This `log` is a function outside the `define`, not NetSuite's (#346), so nothing is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["./logger"], (logger) => {
	log.debug("not", "NetSuite's");
	const onRequest = () => {};
	return { onRequest };
});
function log() {}
log.debug = () => {};
