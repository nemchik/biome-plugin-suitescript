define(['N/runtime', 'N/search', 'N/record', 'N/https', 'N/cache', 'N/log', 'N/util'], (runtime, search, record, https, cache, log, util) => {
	// Verified to work at module scope, and not governed: noModuleScopeInit reports only the first.
	const script = runtime.getCurrentScript();
	const column = search.createColumn({ name: 'entityid' });
	// Governed (Oracle's governance table): noModuleScopeApiCalls.
	const rows = search.create({ type: 'customer' }).run().getRange({ start: 0, end: 1 });
	const loaded = record.load({ type: 'customer', id: 1 });
	const fields = search.lookupFields.promise({ type: 'customer', id: 1, columns: ['entityid'] });
	const response = https.get({ url: 'https://example.com' });
	const cached = cache.getCache({ name: 'c' }).get({ key: 'k' });
	// Globals: neither rule.
	log.debug({ title: 'loaded', details: 'yes' });
	const isArray = util.isArray(rows);
	const onRequest = () => {
		record.load({ type: 'customer', id: 1 });
		search.lookupFields({ type: 'customer', id: 1, columns: ['entityid'] });
		runtime.getCurrentScript();
		return { script, column, rows, loaded, fields, response, cached, isArray };
	};
	return { onRequest };
});
