// noRefusedModuleScopeCalls: uses at a Suitelet's module scope, outside try and conditions,
// that NetSuite refuses at script record creation or that fail on every run
// (docs/verification/results/unrunnable-entry-scripts.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime', 'N/search', 'N/record', 'N/https', 'N/format', 'N/log'], (runtime, search, record, https, format, log) => {
	// Work at record creation: not reported.
	const script = runtime.getCurrentScript();
	const column = search.createColumn({ name: 'entityid' });
	// Reported: 8 (search.create and getRange on one line).
	const created = record.create({ type: 'customer' });
	const user = runtime.getCurrentUser();
	const env = runtime.envType;
	const date = format.format({ value: new Date(), type: format.Type.DATE });
	log.debug('loaded', 'yes');
	const rows = search.create({ type: 'customer' }).run().getRange({ start: 0, end: 1 });
	const response = https.get({ url: 'https://example.com' });
	// Caught or conditional: noModuleScopeApiCalls' (governed) or not reported.
	let loaded;
	try {
		loaded = record.load({ type: 'customer', id: 1 });
	} catch (e) {
		loaded = e;
	}
	if (script) {
		record.load({ type: 'customer', id: 2 });
	}
	const maybe = script ? record.load({ type: 'customer', id: 3 }) : null;
	const onRequest = () => {
		record.load({ type: 'customer', id: 4 });
		return { column, created, user, env, date, rows, response, loaded, maybe };
	};
	return { onRequest };
});
