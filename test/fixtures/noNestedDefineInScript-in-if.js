// A define inside an if in the factory runs only when the condition holds, which was
// not tested: noMultipleDefine reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	if (runtime.envType === 'SANDBOX') {
		define([], () => ({ other: 1 }));
	}
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
