// This `log` is a destructured parameter, not NetSuite's (#346), so nothing is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["./logger"], ({ log }) => {
	log.debug("not", "NetSuite's");
	const onRequest = () => {};
	return { onRequest };
});
