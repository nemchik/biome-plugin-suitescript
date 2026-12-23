// The wrapper's define is NetSuite's, so the top-level require does not stand in place of a
// define (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
((define) => {
	define([], () => ({ onRequest: () => {} }));
})(globalThis.define);
require(["N/log"], (log) => log.debug("loaded"));
