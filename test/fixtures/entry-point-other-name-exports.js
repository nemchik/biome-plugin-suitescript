/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
// Reported: set on the `exports` and the `module.exports` define provides.
define(["exports", "module", "N/search"], (exports, module, search) => {
	const find = () => {
		// Not reported: a callback returns to its own caller.
		[1].map(() => {
			return search.create({ type: "customer" }).run().getRange({ start: 0, end: 1 });
		});
		return search.create({ type: "customer" }).run().getRange({ start: 0, end: 10 });
	};
	const onMap = (context, value) => context.write({ key: "a", value });
	const onSummary = () => { /* nothing to do yet */ };
	exports.getInputData = find;
	exports.map = onMap;
	module.exports.summarize = onSummary;
});
