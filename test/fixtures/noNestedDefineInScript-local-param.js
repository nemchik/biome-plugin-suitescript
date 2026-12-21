// A factory parameter named define shadows RequireJS's: the call is not an AMD define,
// and neither rule reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime', './define-shim'], (runtime, define) => {
	define([], () => ({ other: 1 }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
