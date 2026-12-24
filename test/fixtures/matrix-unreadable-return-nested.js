// An untagged script with a nested `return` whose names cannot be read (#360). The other one
// returns an entry point, so the file is a script without its tag, not a library.
define(["N/record", "./make"], (record, make) => {
	const r = record.load({ type: "customer", id: 1 });
	const onRequest = () => {};
	if (r.x) return make();
	return { onRequest };
});
