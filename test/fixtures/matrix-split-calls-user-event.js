// Matrix: a tagged user event script whose calls are split over several lines.
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/record'], (record) => {
	function beforeLoad(context) {
		context
			.form
			.addButton({ id: 'total', label: 'Total' });
	}
	function beforeSubmit(context) {
		record
			.load({ type: 'customer', id: context.newRecord.id });
	}
	return { beforeLoad, beforeSubmit };
});
