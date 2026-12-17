/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(['N/search'], (search) => {
	const pageInit = async () => {
		await search.lookupFields.promise({ type: search.Type.CURRENCY, id: 1, columns: ['name'] });
	};
	// Reported: NetSuite does not wait for the promise and treats it as true.
	const saveRecord = async (context) => {
		await pageInit();
		return context.currentRecord.getValue({ fieldId: 'custrecord_ok' }) === true;
	};
	// Reported: the validate entry points do not wait for the promise either.
	async function validateField() {
		return true;
	}
	const validateLine = async () => false;
	return { pageInit, saveRecord, validateField, validateLine };
});
