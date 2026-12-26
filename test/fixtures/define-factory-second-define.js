// NetSuite runs the first define, so the originals report the second one's modules.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({ onRequest: () => {} }));
define(["N/notReal"], factory);

function factory(notReal) {
	return { other: notReal };
}
