// A governed call after an early return in the define callback may not run, so it is
// not noRefusedModuleScopeCalls'; noModuleScopeApiCalls reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/record'], (record) => {
	const skip = typeof record === 'undefined';
	if (skip) {
		return { onRequest: () => {} };
	}
	const created = record.create({ type: 'customer' });
	const onRequest = () => created;
	return { onRequest };
});
