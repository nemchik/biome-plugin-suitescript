/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/record"], (record) => {
	// Reported: the module does not return it, but the entry point calls it.
	const beforeSubmit = (context) => {
		if (context.type === "create") record.load({ type: "customer", id: context.newRecord.id });
	};
	return { beforeLoad: (context) => beforeSubmit(context) };
});
