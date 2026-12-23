// Matrix: a tagged map/reduce script that returns its functions under other names.
/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/search'], (search) => {
	function findInput() {
		return search.create({ type: 'customer' }).run().getRange({ start: 0, end: 10 });
	}
	function onMap(context, value) {
		context.write({ key: context.key, value });
	}
	function onSummary() { /* empty */ }
	return { getInputData: findInput, map: onMap, summarize: onSummary };
});
