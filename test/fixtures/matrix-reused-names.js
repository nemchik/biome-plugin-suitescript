// A module's name reused where the call cannot see it (#346) hides nothing: every call
// marked "reported" runs while define does, on the module.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search", "N/record", "N/query", "N/file", "N/runtime"], (
	search,
	record,
	query,
	file,
	runtime,
) => {
	const s = search.create({ type: "customer" }); // reported
	const run = (search) => search;

	// In the same expression list.
	const pair = [record.load({ type: "customer", id: 1 }), (record) => record]; // reported

	// In a sibling block, loop and catch clause.
	{
		const query = { load: () => {} };
		query.load({ id: 1 });
	}
	for (const query of []) query.load();
	try {
		run();
	} catch (query) {
		query.load();
	}
	const q = query.load({ id: 1 }); // reported

	// In a class's method, static block and name.
	const Loader = class file {
		static {
			var file = { load: () => {} };
			file.load();
		}
		load(file) {
			return file;
		}
	};
	const f = file.load({ id: 1 }); // reported

	// The global log.
	const write = (log) => log.debug("a", "b");
	log.debug("loading", "now"); // reported

	const user = (runtime) => runtime;
	const script = runtime.getCurrentScript(); // reported by noModuleScopeInit
	if (script) {
		const again = search.load({ id: 1 }); // reported by noModuleScopeApiCalls
		run((search) => again);
	}

	const onRequest = () => [s, pair, q, f, Loader, write, user];
	return { onRequest };
});
