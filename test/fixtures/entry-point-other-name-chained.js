/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/record"], (record) => {
	const run = (context) => { // reported: it is beforeSubmit as well as beforeLoad
		record.load({ type: "customer", id: context.newRecord.id });
	};
	const script = {};
	script.beforeSubmit = script.beforeLoad = run;
	return script;
});
