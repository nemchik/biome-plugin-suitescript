/**
 * @NApiVersion 2.1
 * @NModuleScope SameAccount
 */
// A project's own function is not the 1.0 API, whatever its name.
define(["N/record"], (record) => {
	function nlapiLoadRecord(type, id) {
		return record.load({ id, type });
	}
	const loadCustomer = (id) => nlapiLoadRecord("customer", id);
	return { loadCustomer };
});
