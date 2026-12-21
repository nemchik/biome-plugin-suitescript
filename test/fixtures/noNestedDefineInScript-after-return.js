// A define after a statement that can return may never run: noMultipleDefine reports
// it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	const onRequest = () => runtime.getCurrentScript();
	if (runtime.envType === 'SANDBOX') {
		return { onRequest };
	}
	define([], () => ({ other: 1 }));
	return { onRequest };
});
