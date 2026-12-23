// A callback that declares its own log is not calling NetSuite's: not reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const log = { debug: () => {} };
	log.debug('loaded', 'local');
	const onRequest = () => {};
	return { onRequest };
});
