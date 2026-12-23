// The parameter is a define of the file's own. That does not mean the file has no define, so
// requireDefineInScript has no finding for the top-level require (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
((define) => {
	define([], () => ({ onRequest: () => {} }));
})(globalThis.define);
require(["N/log"], (log) => log.debug("loaded"));
