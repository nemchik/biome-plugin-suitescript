// Matrix: an untagged ES module with client entry-point names and no N/ import: not
// SuiteScript, so no rule reads it as a script.
export function pageInit() { /* empty */ }
export function fieldChanged() { /* empty */ }
export function validateField(context) {
	console.log(context.fieldId);
}
export async function saveRecord() {
	window.alert('saving');
	return true;
}
