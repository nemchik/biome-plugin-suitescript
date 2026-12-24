// A file-level `var log;` with no value, never assigned, leaves NetSuite's `log` as it is (by
// JavaScript's rule for a script, unverified on NetSuite), so the call is reported.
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
