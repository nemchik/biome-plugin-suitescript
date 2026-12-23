// This `log` is a variable outside the `define`, not NetSuite's (#346), so nothing is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const log = { debug: () => {} };
define(["./logger"], (logger) => {
	log.debug("not", "NetSuite's");
	const onRequest = () => {};
	return { onRequest };
});
