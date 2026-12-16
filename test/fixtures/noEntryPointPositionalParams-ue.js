/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([], () => ({
	// Reported: the 1.0 (type, form, request) signature, inline in the returned object.
	beforeLoad: (type, form, request) => form.addField({ id: "custpage_x", type, label: request }),
	beforeSubmit(context) {
		// Not reported: a nested function inside an entry point.
		const afterSubmit = (a, b) => a + b;
		return afterSubmit(context.type, 1);
	},
	// Not reported: one context object.
	afterSubmit: (context) => context.newRecord,
}));
