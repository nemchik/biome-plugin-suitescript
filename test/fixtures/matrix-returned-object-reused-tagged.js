// The right side uses the returned object, so it may set more names than can be read, and
// the script is not said to return no entry point (#359).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const handlers = { helper: () => {} };
	handlers.onrequest = handlers.helper;
	return handlers;
});
