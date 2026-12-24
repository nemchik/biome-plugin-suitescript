// A spread hides some returned names, and the one beside it is an entry point (#360).
define(["N/record", "./handlers"], (record, handlers) => {
	const r = record.load({ type: "customer", id: 1 });
	const onRequest = () => r;
	return { ...handlers, onRequest };
});
