// wrap's define is NetSuite's, but only the call of wrap says so. No minimal rule guesses: the
// file may call NetSuite's define, so requireDefineInScript has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function wrap(define) {
	define(["N/log"], (log) => ({ onRequest: () => log.debug("a", "b") }));
}
wrap(define);
require(["N/log"], (log) => log.debug("a", "b"));
