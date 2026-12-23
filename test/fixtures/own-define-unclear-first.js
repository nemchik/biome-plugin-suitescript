// The first call may be NetSuite's define, by way of wrap, and then NetSuite uses what it
// returns: requireEntryPoint does not guess that the second is the one that counts (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function wrap(define) {
	define([], () => ({ onRequest: () => {} }));
}
wrap(define);
define([], () => ({ helper: 1 }));
