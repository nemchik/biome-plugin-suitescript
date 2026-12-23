// The file has its own define, so nothing says which module `s` holds. It may be N/search, whose
// createColumn takes other options: requireQueryOptions has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search"], (s) => {
	const onRequest = (context) => {
		const columns = [s.createColumn({ name: "entityid" })];
		context.response.write(String(s.create({ type: "customer", columns }).runPaged().count));
	};
	return { onRequest };
});
const each = (define) => define;
