/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// A client script template keeps stubs for entry points it does not return.
// Only the returned saveRecord is an entry point.
define([], () => {
	function pageInit(context) {
		context.currentRecord.getValue({ fieldId: "memo" });
	}

	function saveRecord(context) {}

	function validateField(context) {}

	function lineInit(context) { /* empty */ }

	return {
		pageInit: pageInit,
		saveRecord: saveRecord,
		// validateField: validateField,
		// lineInit: lineInit,
	};
});
