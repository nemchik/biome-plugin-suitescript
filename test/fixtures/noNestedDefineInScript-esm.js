// An ES module source whose define factory calls define: its build wraps the file in a
// define of its own, a shape not deployed, so noMultipleDefine reports the inner one.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import runtime from 'N/runtime';

define([], () => {
	define([], () => ({ other: 1 }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
