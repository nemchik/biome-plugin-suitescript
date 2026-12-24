/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
// The returned names cannot be read, so a copy with an entry point's name may be that entry
// point: only one the module can return.
define(["N/search"], (search) => {
	// Not reported: a variable inside another function, and a parameter's default.
	const toKey = (row, index) => `${row}${index}`;
	const toLine = (row, index) => `${row}${index}`;
	function getInputData() {
		const map = toKey;
		return ["a"].map(map);
	}
	const each = (rows, reduce = toLine) => rows.map((row) => reduce(row));
	const total = (context, extra) => extra; // reported: a copy at module level
	const summarize = total;
	return Object.freeze({ getInputData, each, summarize });
});
