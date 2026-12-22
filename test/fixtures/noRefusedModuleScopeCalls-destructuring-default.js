/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A default in destructuring runs only when the value is undefined, so it may not run
// while the define callback runs; noModuleScopeApiCalls reports the governed call.
define(['N/record'], (record) => {
	const settings = { type: 'salesorder' };
	const { type = record.Type.SALES_ORDER } = settings;
	const [first = record.create({ type: 'customer' })] = [settings];
	const onRequest = (context) => {
		context.response.write(`${type} ${first}`);
	};
	return { onRequest };
});
