/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported, each on its own line: objects traced to N/query.
define(["N/query", "N/log"], (query, log) => {
	const q = query.create({ type: "customer" });
	const alias = query;
	const loaded = alias.load({ id: "custworkbook_a" });
	let later;
	let empty = null;
	const onRequest = () => {
		q.columns = [q.createColumn({ formula: "1" })]; // needs the type
		alias.createColumn({}); // needs a fieldId or a formula
		loaded.createSort({}); // needs the column
		q.autoJoin({ fieldId: "salesrep" }).createColumn({}); // needs a fieldId or a formula
		q.root.createCondition({ fieldId: "id" }); // needs the operator
		const { root } = q;
		root.createColumn({}); // needs a fieldId or a formula
		later = query.create({ type: "customer" });
		later.createSort({}); // needs the column
		empty = later.join({ fieldId: "salesrep" });
		empty.createColumn({}); // needs a fieldId or a formula
		let joined = query.create({ type: "customer" });
		joined = joined.join({ fieldId: "salesrep" });
		joined.createSort({}); // needs the column
		log.debug({ title: "done" });
	};
	return { onRequest };
});
