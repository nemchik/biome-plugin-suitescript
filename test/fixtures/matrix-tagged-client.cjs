// Matrix: a tagged client script in a .cjs file (parsed as a script), with code at top
// level, in its define and in a later define.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
function fieldChanged() { /* empty */ }
define([], () => {
	function pageInit() { /* empty */ }
	function validateField(context) {
		console.log(context.fieldId);
	}
	return { pageInit, validateField };
});
define([], () => {
	async function saveRecord() {
		return true;
	}
	return { saveRecord, fieldChanged };
});
