/**
 * @NApiVersion 2.1
 * @NScriptType WorkflowActionScript
 */
define([], () => {
	// Not reported: the declared type is not a user event script, whatever the names returned.
	const beforeSubmit = (context) => context.type === 'create';
	return { beforeSubmit };
});
