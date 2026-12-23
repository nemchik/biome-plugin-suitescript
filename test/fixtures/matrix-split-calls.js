// Matrix: a tagged Suitelet whose calls to N/ modules are split over several lines, one with
// a comment between its parts.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/https', 'N/log', 'N/query', 'N/record', 'N/search'], (
	https,
	log,
	query,
	record,
	search,
) => {
	search
		.load({ id: 'customsearch_a' });
	const onRequest = (context) => {
		const answer = https
			.get({
				url: 'http://example.com',
				headers: { my_header: 'a', Host: 'b' },
			});
		log
			.debug('only a title');
		log
			.debug({
				title: 'answer',
				details: JSON
					.stringify(answer),
			});
		https
			.requestSuitelet({ scriptId: 'a', deploymentId: 'b', headers: { Authorization: 'c' } });
		https
			.createSecretKey({ guid: 'a', secret: 'custsecret_a' });
		query
			// every column
			.runSuiteQL({ query: 'SELECT * FROM customer LIMIT 5' });
		query
			.runSuiteQLPaged
			.promise({ query: `SELECT id FROM customer WHERE id = ${context.request.parameters.id}` });
		record
			.load({ id: context.request.parameters.id });
		record
			.bogus();
		for (const id of ['1', '2']) {
			search
				.lookupFields({
					id,
					type: 'customer',
					columns: ['email'],
				});
		}
		search
			.create({ type: 'PurchOrd' })
			.run()
			.each((result) => {
				log
					.audit({ title: 'result', details: result.id });
			});
	};
	return { onRequest };
});
