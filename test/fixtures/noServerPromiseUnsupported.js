define(['N/record', 'N/email', 'N/file', 'N/render', 'N/search', 'N/query', 'N/https', 'N/http', 'N/transaction', 'N/llm', 'N/dataStore'], (record, email, file, render, search, query, https, http, transaction, llm, dataStore) => {
	const onRequest = async (context) => {
		await record.load.promise({ type: 'customer', id: 1 });
		await record.submitFields.promise({ type: 'customer', id: 1, values: {} });
		await email.send.promise({ author: 1, recipients: 1, subject: 's', body: 'b' });
		await file.load.promise({ id: 1 });
		await render.xmlToPdf.promise({ xmlString: '<pdf/>' });
		await search.lookupFields.promise({ type: 'customer', id: 1, columns: ['entityid'] });
		await query.runSuiteQL.promise({ query: 'SELECT id FROM customer' });
		await https.get.promise({ url: 'https://example.com' });
		await http.get.promise({ url: 'https://example.com' });
		await transaction.void.promise({ type: 'salesorder', id: 1 });
		await llm.generateText.promise({ prompt: 'hi' });
		await dataStore.toString();
		const local = { load: { promise: () => 1 } };
		local.load.promise();
		context.response.write('ok');
	};
	return { onRequest };
});
