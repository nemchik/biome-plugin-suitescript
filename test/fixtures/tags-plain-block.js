/*
 * A plain block comment, not JSDoc: NetSuite does not read tags here
 * (docs/verification/results/apiversion-tag-in-library-body.md), so both are missing.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const onRequest = (context) => {
		context.response.write({ output: 'ok' });
	};
	return { onRequest };
});
