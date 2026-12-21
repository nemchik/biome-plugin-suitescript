// A define after a statement that can throw may never run: noMultipleDefine reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	if (!runtime.getCurrentScript()) {
		throw new Error('no script');
	}
	define([], () => ({ other: 1 }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
