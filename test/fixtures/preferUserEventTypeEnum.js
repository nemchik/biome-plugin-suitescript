/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/log'], (log) => {
	// Reported: string literals compared with the event type.
	const beforeLoad = (context) => {
		if (context.type === 'view') return;
		if ('copy' == context.type) return;
		switch (context.type) {
			case 'create':
				log.debug({ title: 'create', details: '' });
				break;
			case context.UserEventType.EDIT:
				break;
			default:
				break;
		}
	};
	function beforeSubmit(scriptContext) {
		if (scriptContext.type !== 'xedit') return;
	}
	const afterSubmit = ({ type, newRecord }) => {
		if (type !== 'delete') log.debug({ title: 'saved', details: newRecord.id });
		// Not reported: a field value that is not the event type.
		if (newRecord.type === 'salesorder') return;
		const helper = (context) => context.type === 'create';
		helper({ type: 'create' });
	};
	return { beforeLoad, beforeSubmit, afterSubmit };
});
