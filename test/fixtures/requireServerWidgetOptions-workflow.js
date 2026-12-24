/**
 * @NApiVersion 2.1
 * @NScriptType WorkflowActionScript
 */
// Reported: the form NetSuite passes to onAction.
define([], () => ({
	onAction(context) {
		context.form.addButton({ label: "A" }); // needs the id
	},
}));
