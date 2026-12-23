// requireEntryPoint: the entry point is the second name a chained assignment sets, which
// the rule reads, so it does not report the file (#359).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const onRequest = () => {};
	const handlers = {};
	handlers.handler = handlers.onRequest = onRequest;
	return handlers;
});
