// A define inside an entry point runs only when the entry point is called, which was
// not tested: noMultipleDefine reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	const onRequest = () => {
		define([], () => ({ other: 1 }));
		return runtime.getCurrentScript();
	};
	return { onRequest };
});
