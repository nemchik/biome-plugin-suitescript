// A `var define;` inside the factory is a local undefined, not RequireJS's define: the
// inner call is no AMD define, and neither rule reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	var define;
	if (define) {
		define([], () => ({ other: 1 }));
	}
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
