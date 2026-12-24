// No returned name that can be read is an entry point, so the file is a library (#360).
define(["N/record", "./make"], (record, make) => {
	const r = record.load({ type: "customer", id: 1 });
	if (r.x) return { helper: () => r };
	return make();
});
