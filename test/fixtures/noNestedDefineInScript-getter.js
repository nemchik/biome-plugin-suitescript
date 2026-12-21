// A return inside a getter before the inner define does not end the factory: the
// define still runs every time, so noNestedDefineInScript reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	const settings = {
		get id() {
			return runtime.getCurrentScript().id;
		},
	};
	define([], () => ({ other: settings }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
