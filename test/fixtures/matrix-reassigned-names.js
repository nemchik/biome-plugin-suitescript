// A name assigned before a call may not hold the module there (#346). The calls marked
// "reported" run before their name is assigned, or the assignment is to another variable.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([
	"N/search",
	"N/record",
	"N/query",
	"N/file",
	"N/config",
	"N/currency",
], (search, record, query, file, config, currency) => {
	const local = { create: () => {}, load: () => {}, debug: () => {} };

	search.create({ type: "customer" }); // reported
	search = local;
	search.create({});

	record = record.load({ type: "customer", id: 1 }); // reported
	record.load({});

	({ query } = { query: local });
	query.load({});
	for (file of [local]);
	file.load({});
	if (local) {
		config = local;
	}
	config.load({});

	{
		let currency;
		currency = local;
		currency.exchangeRate({});
	}
	currency.exchangeRate({ source: "USD", target: "EUR" }); // reported

	log.debug("loading", "now"); // reported
	log = local;
	log.debug("not", "NetSuite's");

	const onRequest = () => {};
	return { onRequest };
});
