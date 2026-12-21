// The factory binds define to a local function: the call is not RequireJS's define,
// and neither rule reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	const define = (deps, factory) => factory(deps);
	define([], () => ({ other: 1 }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
