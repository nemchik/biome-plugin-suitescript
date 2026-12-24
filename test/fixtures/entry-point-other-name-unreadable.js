/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
// The returned names cannot be read, so a function or a copy with an entry point's name may
// be that entry point. One with another name is one only where the source gives it the name.
define(["N/record", "./shared"], (record, shared) => {
	const onSave = (context, form) => { // `beforeSubmit` may be returned: a reload is reported, `form` is not (the wrapper may pass it)
		record.load({ type: "customer", id: context.newRecord.id });
	};
	const beforeSubmit = onSave;
	const onLoad = (context, form) => form; // reported: returned as beforeLoad
	const helper = (context, form) => form; // not reported
	return { ...shared.wrap({ beforeSubmit }), beforeLoad: onLoad, other: helper };
});
