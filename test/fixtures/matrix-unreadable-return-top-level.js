// The top-level `return` cannot be read, and the nested one returns an entry point (#360).
define(["N/record", "./make"], (record, make) => {
	const r = record.load({ type: "customer", id: 1 });
	const onRequest = () => {};
	if (r.x) return { onRequest };
	return make();
});
