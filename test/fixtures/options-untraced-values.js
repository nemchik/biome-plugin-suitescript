/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: nothing in the file says that the object is a query, a form or a response, or something
// else gives it a value too.
define(["N/query", "N/ui/serverWidget", "./grid", "N/https"], (query, serverWidget, grid, https) => {
	const addTo = (form) => form.addField({ label: "A" });
	const answer = (response) => response.write({});
	const onRequest = (context) => {
		let form = serverWidget.createForm({ title: "A" });
		addTo(form);
		form = grid.make();
		form.addField({ label: "A" });
		let q;
		if (context.request.method === "GET") q = query.create({ type: "customer" });
		else q = grid.make();
		q.createColumn({ label: "A" });
		serverWidget.createForm({ title: "A" }).addButton({ id: "a", label: "A" }).addField({ label: "A" });
		grid.form.addField({ label: "A" });
		answer(context.response);
		// An N/http.ClientResponse has no such method, and the options are not what is wrong.
		const response = https.get({ url: "https://example.com" });
		response.getHeader({});
	};
	// Not an entry point: the module does not return it.
	const beforeLoad = (context) => context.form.addField({ label: "A" });
	const helper = (context) => context.response.write({});
	return { onRequest, helper };
});
