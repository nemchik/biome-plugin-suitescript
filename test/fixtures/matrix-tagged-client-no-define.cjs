// Matrix: a tagged client script in a .cjs file with no define. Nothing returns its
// functions, so none is an entry point.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
function pageInit() { /* empty */ }
function validateField(context) {
	console.log(context.fieldId);
}
async function saveRecord() {
	window.alert('saving');
	return true;
}
