// The right side uses the returned object, so other names may be missing, but the one that
// can be read is still another script type's entry point (#359).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const handlers = { helper: () => {} };
	handlers.beforeLoad = handlers.helper;
	return handlers;
});
