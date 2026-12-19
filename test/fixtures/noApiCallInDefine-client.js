// A governed call at a client script's module scope: no client script record was tested,
// so this is noModuleScopeApiCalls', not noApiCallInDefine's.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(['N/record'], (record) => {
	const loaded = record.load({ type: 'customer', id: 1 });
	return { pageInit: () => loaded };
});
