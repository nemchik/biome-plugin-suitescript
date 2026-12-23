/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/search'], (search) => {
	function getInputData() {
		const results = search.create({ type: 'customer' }).run(). // the first page
			getRange({ start: 0, end: 10 });
		return results;
	}
	return { getInputData };
});
