/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
import type { EntryPoints } from "N/types";

function check(context: EntryPoints.Client.validateFieldContext) { // reported
	if (context.fieldId) return true;
}
const save = (context: EntryPoints.Client.saveRecordContext) => { // reported
	if (context.currentRecord) return true;
};
const helper = () => {};
export { check as validateField, helper as other };
export const saveRecord = save;
