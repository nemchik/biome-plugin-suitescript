// This `log` is a name in a rest parameter's pattern, not NetSuite's (#346), so nothing is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["./logger"], (logger, ...[log]) => {
	log.debug("not", "NetSuite's");
	const onRequest = () => {};
	return { onRequest };
});
