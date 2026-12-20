// requireEntryPoint: the returned object gets its entry point from Object.assign, which
// the rule cannot read, so it does not report the file.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const handlers = {};
	Object.assign(handlers, { onRequest: (context) => context.response.write("ok") });
	return handlers;
});
