/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported, each on its own line: every value the variable is given is a form, or `null`.
define(["N/ui/serverWidget"], (ui) => {
	function onRequest(context) {
		const isFirst = context.request.method === "GET";
		if (isFirst) {
			var twice = ui.createForm({ title: "A" });
		} else {
			var twice = ui.createForm({ title: "B" });
		}
		twice.addButton({ label: "A" }); // needs the id
		let later = null;
		later = ui.createForm({ title: "A" });
		later.addButton({ label: "A" }); // needs the id
		const { response } = context;
		response.writePage({ pageObject: later });
	}
	return { onRequest };
});
