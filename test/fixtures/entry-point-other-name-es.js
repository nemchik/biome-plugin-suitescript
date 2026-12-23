/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
import * as record from "N/record";

// Reported: exported under an entry point's name.
function onLoad(context, form) {
	if (context.type === "create") form.addButton({ id: "custpage_a", label: "A" });
}
const onSave = (context) => {
	record.load({ type: "customer", id: context.newRecord.id });
};
const onSaved = () => { /* nothing to do yet */ };
// Not reported: exported under a name that is no entry point.
function helper(context, form) {
	if (context.type === "create") record.load({ type: "customer", id: context.newRecord.id });
	return form;
}
export { helper as other, onLoad as beforeLoad, onSave as beforeSubmit };
export const afterSubmit = onSaved;
