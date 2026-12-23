// A chain that starts at another object still sets a name on the returned one, here a
// misspelled one, so the script returns no entry point (#359).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const onRequest = () => {};
	const own = {};
	const handlers = {};
	own.exports = handlers.onrequest = onRequest;
	return handlers;
});
