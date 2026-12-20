// requireEntryPoint: a Suitelet whose returned object gets an entry point only in a
// static member assignment, which the rule reads, so it is not reported; and nothing
// else touches the object.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const handlers = {};
	handlers.onRequest = (context) => context.response.write("ok");
	return handlers;
});
