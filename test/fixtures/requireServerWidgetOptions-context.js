/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
// Reported: the form NetSuite passes to beforeLoad, returned under another name.
define([], () => {
	const load = (scriptContext) => {
		scriptContext.form.addButton({ label: "A" }); // needs the id
		const { form } = scriptContext;
		form.addSubtab({ id: "custpage_a" }); // needs the label
	};
	return { beforeLoad: load };
});
