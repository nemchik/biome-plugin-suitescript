// Matrix: a tagged Suitelet whose calls break after a dot, or hold a comment between their parts.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/query', 'N/search', 'N/ui/serverWidget'], (query, search, serverWidget) => {
	const onRequest = (context) => {
		query.
			runSuiteQL({ query: 'SELECT * FROM customer' });
		query.
			runSuiteQLPaged({ query: 'SELECT id FROM customer' });
		query
			.runSuiteQL
			.promise({ query: 'SELECT id FROM customer LIMIT 5' });
		query.
			runSuiteQL({ query: 'SELECT t.id FROM transaction t JOIN SystemNote s ON s.recordid = t.id' });
		query.
			create({ type: 'customer' }).
			createColumn({ alias: 'a' });
		context.response.
			setHeader({ name: 'Set-Cookie', value: 'a=b' });
		context.response.
			addHeader({ name: 'Location', value: '/' });
		context /* the answer */.response // on one line
			.setHeader({ name: 'Access-Control-Allow-Origin', value: '*' });
		serverWidget.createForm({ title: 'A' }).
			addField({ id: 'total', type: serverWidget.FieldType.DATETIME });
		const line = context.newRecord.
			findSublistLineWithValue({ sublistId: 'item', fieldId: 'item', value: '1' });
		if (line > 0) return;
		for (let i = 1; i <= context.newRecord.
			getLineCount({ sublistId: 'item' }); i++) {
			context.newRecord.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i });
		}
		['1', '2'].
			forEach((id) => {
				search.load({ id });
			});
		search.create({ type: 'customer' }).
			run().
			each((result) => {
				log.debug({ title: 'result', details: result.id });
			});
	};
	return { onRequest };
});
