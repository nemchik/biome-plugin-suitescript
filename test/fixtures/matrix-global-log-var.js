// A file-level `var log;` with no value, never assigned, leaves NetSuite's `log` as it is, so
// the call at module scope is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
var log;
define([], () => {
	log.debug("at", "module scope");
	const onRequest = () => {};
	return { onRequest };
});
