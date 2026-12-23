// This `log` is a parameter of a function around the `define`, not NetSuite's (#346), so nothing is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
((log) => {
	define(["./logger"], (logger) => {
		log.debug("not", "NetSuite's");
		const onRequest = () => {};
		return { onRequest };
	});
})({ debug: () => {} });
