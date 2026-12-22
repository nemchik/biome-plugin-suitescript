// Matrix: an untagged ES module with client entry-point names that imports N/: a client
// script whose tag is missing.
import dialog from 'N/ui/dialog';

export function pageInit() { /* empty */ }
export function fieldChanged() { /* empty */ }
export function validateField(context) {
	dialog.alert({ title: 'field', message: context.fieldId });
}
export async function saveRecord() {
	window.alert('saving');
	return true;
}
