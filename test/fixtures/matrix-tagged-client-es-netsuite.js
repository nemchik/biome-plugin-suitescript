// Matrix: a tagged client script as an ES module that imports N/.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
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
