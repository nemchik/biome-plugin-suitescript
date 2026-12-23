// An untagged map/reduce script with no map or reduce. Its factory is a `const` function
// with a name of its own.
const factory = function factory(search) {
	const getInputData = () => search.create({ type: "customer" });
	const summarize = (summary) => summary.usage;
	return { getInputData, summarize };
};
define("customers", ["N/search"], factory);
