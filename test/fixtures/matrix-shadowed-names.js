// Every way a local can hide a module's name at a call (#346): none of these calls is on
// the module, so none is reported.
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
	"N/runtime",
	"N/format",
], (search, record, query, file, config, currency, runtime, format) => {
	const local = { create: () => {}, load: () => {}, getCurrentUser: () => {} };

	// `var` is hoisted out of a block and a loop's head.
	if (local) {
		var search = local;
	}
	search.create({});
	for (var record of [local]);
	record.load({});
	for (var i = 0, query = local; i < 1; i++);
	query.load({});

	// A function declaration, called before its line, and one in a block.
	file.load({});
	function file() {}
	log.debug("not", "NetSuite's");
	{
		function log() {}
	}

	// `let`, `const` and `class` in a block, also from a nested block.
	{
		const config = local;
		{
			config.load({});
		}
	}
	{
		config.load({});
		class config {}
	}

	// Destructuring, with a default and a rest.
	{
		const { a: config } = local;
		config.load({});
	}
	{
		const { a: { b: config = local } = {} } = local;
		config.load({});
	}
	{
		const [, ...config] = [local];
		config.load({});
	}

	// Loop heads.
	for (let config = local; config.load({}); );
	for (const config of [local]) config.load({});
	for (const config in local) {
		config.load({});
	}

	// A catch parameter, plain and destructured.
	try {
		local.load();
	} catch (config) {
		config.load({});
	}
	try {
		local.load();
	} catch ({ config }) {
		config.load({});
	}

	// A switch's cases share one scope.
	switch (local) {
		case 1:
			config.load({});
			break;
		default:
			let config;
	}

	// A class static block, with a `var` of its own, and a class expression's name.
	class Loader {
		static {
			if (local) {
				var currency = local;
			}
			currency.exchangeRate({});
		}
	}
	const Named = class runtime {
		static user = runtime.getCurrentUser();
	};

	// Parameters and variables of an immediately invoked function.
	((format) => {
		format.format({});
	})(local);
	(function () {
		var format = local;
		format.format({});
	})();

	const onRequest = () => [Loader, Named];
	return { onRequest };
});
