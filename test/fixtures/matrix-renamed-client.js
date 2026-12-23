// Matrix: a tagged client script that returns its functions under other names.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
	function onInit() { /* empty */ }
	function checkField(context) {
		if (context.fieldId) return true;
	}
	async function checkRecord() {
		return true;
	}
	return { pageInit: onInit, validateField: checkField, saveRecord: checkRecord };
});
