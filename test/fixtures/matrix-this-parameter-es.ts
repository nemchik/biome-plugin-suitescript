// Matrix: a tagged user event script as an ES module whose functions have a TypeScript
// `this` parameter.
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
import record from "N/record";

export function beforeLoad(this: any, context: any, form: any) {
	if (context.type === "create") form.addButton({ id: "custpage_a", label: "A" });
}
export function beforeSubmit(this: any, { newRecord, type }: any) {
	if (type === "edit") record.load({ id: newRecord.id, type: "customer" });
}
export function afterSubmit(this: any) {
	// nothing yet
}
