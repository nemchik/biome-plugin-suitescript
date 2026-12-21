// The factory declares its own define (hoisted, after the return): the call is not
// RequireJS's define, the file runs, and neither rule reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	define([], () => ({ other: 1 }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
	function define(deps, factory) {
		return factory(deps);
	}
});
