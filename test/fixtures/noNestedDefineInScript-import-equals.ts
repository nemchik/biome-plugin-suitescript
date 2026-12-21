// TypeScript's import-equals makes the file a module its build wraps in a define of its
// own, a shape not deployed: noMultipleDefine reports the inner define.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import runtime = require('N/runtime');

define([], () => {
	define([], () => ({ other: 1 }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
