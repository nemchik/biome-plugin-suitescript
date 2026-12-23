// Matrix: a tagged user event script that returns its functions under other names.
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/record'], (record) => {
	function onLoad(context, form) {
		if (context.type === 'create') form.addButton({ id: 'custpage_a', label: 'A' });
	}
	function onSave(context) {
		record.load({ type: 'customer', id: context.newRecord.id });
	}
	function onSaved() { /* empty */ }
	return { beforeLoad: onLoad, beforeSubmit: onSave, afterSubmit: onSaved };
});
