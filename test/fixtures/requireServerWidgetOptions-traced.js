/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported, each on its own line: objects traced to N/ui/serverWidget.
define(["N/ui/serverWidget"], (ui) => {
	const makers = ui;
	const onRequest = (context) => {
		const isList = context.request.method === "GET";
		const form = makers.createForm({ title: "A" });
		form.addButton({ label: "A" }); // needs the id
		const list = form.addSublist({ id: "custpage_a", label: "A" }); // needs the type
		list.addField({ id: "custpage_b", label: "B" }); // needs the type
		form.getSublist({ id: "custpage_a" }).addButton({ label: "A" }); // needs the id
		ui.createAssistant({ title: "A" }).addFieldGroup({ id: "a" }); // needs the label
		ui.createList({ title: "A" }).addColumn({ id: "a", label: "A" }); // needs the type
		let page;
		if (isList) page = ui.createForm({ title: "A" });
		else page = ui.createForm({ title: "B" });
		page.addTab({ id: "a" }); // needs the label
		context.response.writePage({ pageObject: page });
	};
	return { onRequest };
});
