// Matrix: a tagged client script as an ES module with no N/ import. The tag makes it a
// script, so NetSuite reads its exports as entry points.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
export function pageInit() {}
export function fieldChanged() {}
export function validateField(context) {
	console.log(context.fieldId);
}
export async function saveRecord() {
	window.alert('saving');
	return true;
}
