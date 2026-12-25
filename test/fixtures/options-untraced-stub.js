/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
// Not reported: the module does not return `beforeLoad`, so nothing says what its parameter holds.
define([], () => {
	const beforeLoad = (context) => context.form.addField({ label: "A" });
	const afterSubmit = () => beforeLoad({ form: { addField: (field) => field } });
	return { afterSubmit };
});
