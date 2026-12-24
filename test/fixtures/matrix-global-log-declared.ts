// `declare` only names NetSuite's `log`, so the call at module scope is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
declare const log: { debug(title: string, details: string): void };
define([], () => {
	log.debug("at", "module scope");
	const onRequest = () => {};
	return { onRequest };
});
