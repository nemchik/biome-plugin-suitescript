// The code of es-2x-script-modern-syntax.js in a define: NetSuite reads this file as it is
// written, so noSuiteScript20SyntaxError reports the arrow functions, the two shorthand
// properties, the template literal and `??`, and noModernSyntaxInSuiteScript20 the import()
// (#289). An import() alone does not make a file an ES module.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	const onRequest = (context) => {
		const { id } = runtime.getCurrentUser();
		context.response.write(`user ${id ?? 'none'}`);
		return import('./other');
	};
	return { onRequest };
});
