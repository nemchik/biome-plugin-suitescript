/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/search', 'N/query'], (search, query) => {
	const execute = () => {
		const field = 'email';
		// Reported: a field id, or a name and a join, in place of the options object.
		search.createColumn('entityid');
		search.createColumn(`formulatext`);
		search.createColumn('email', 'salesrep');
		search.createColumn(field, 'salesrep');

		// Left alone: the options object, a variable that may hold one, and other modules.
		search.createColumn({ name: 'entityid' });
		search.createColumn({ name: 'email', join: 'salesrep' });
		search.createColumn(field);
		query.create({ type: 'customer' }).createColumn({ fieldId: 'id' });
		search.create({ type: 'customer', columns: ['entityid', 'email'] });
	};
	return { execute };
});
