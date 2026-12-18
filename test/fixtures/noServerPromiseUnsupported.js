define(['N/record', 'N/email', 'N/file', 'N/render', 'N/search', 'N/query', 'N/https', 'N/http', 'N/transaction', 'N/llm', 'N/dataStore', 'N/action', 'N/dataset', 'N/currency', 'N/runtime', 'N/portlet'], (record, email, file, render, search, query, https, http, transaction, llm, dataStore, action, dataset, currency, runtime, portlet) => {
	const onRequest = async (context) => {
		await record.load.promise({ type: 'customer', id: 1 });
		await record.submitFields.promise({ type: 'customer', id: 1, values: {} });
		await email.send.promise({ author: 1, recipients: 1, subject: 's', body: 'b' });
		await file.load.promise({ id: 1 });
		await render.xmlToPdf.promise({ xmlString: '<pdf/>' });
		await search.lookupFields.promise({ type: 'customer', id: 1, columns: ['entityid'] });
		await query.runSuiteQL.promise({ query: 'SELECT id FROM customer' });
		await https.get.promise({ url: 'https://example.com' });
		await https.createSecretKey.promise({ secret: 'custsecret_x' });
		await http.get.promise({ url: 'https://example.com' });
		await transaction.void.promise({ type: 'salesorder', id: 1 });
		await llm.generateText.promise({ prompt: 'hi' });
		await action.find.promise({ recordType: 'salesorder' });
		await dataset.load.promise({ id: 'custdataset_x' });
		await currency.exchangeRate.promise({ source: 'USD', target: 'EUR' });
		await runtime.getCurrentUser.promise();
		await portlet.resize.promise();
		await dataStore.getCollection.promise('customcollection_x');
		await dataStore.getDatastore.promise('default');
		await dataStore.toString();
		const local = { load: { promise: () => 1 } };
		local.load.promise();
		context.response.write('ok');
	};
	return { onRequest };
});
