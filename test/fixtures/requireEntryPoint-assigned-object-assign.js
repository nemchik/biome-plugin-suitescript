// requireEntryPoint: the right side of an assignment hands the returned object to
// Object.assign, which the rule cannot read, so it does not report the file (#359).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const onRequest = () => {};
	const handlers = {};
	handlers.other = Object.assign(handlers, { onRequest });
	return handlers;
});
