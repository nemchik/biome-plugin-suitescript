// This `log` is the global, replaced outside the `define`, not NetSuite's (#346), so nothing is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
log = { debug: () => {} };
define(["./logger"], (logger) => {
	log.debug("not", "NetSuite's");
	const onRequest = () => {};
	return { onRequest };
});
