/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
	// Not reported: client context.mode has no enum, and this is not a user event script.
	const pageInit = (context) => {
		if (context.mode === 'create') return;
	};
	const beforeLoad = (context) => context.type === 'create';
	return { pageInit, saveRecord: () => beforeLoad({ type: 'edit' }) };
});
