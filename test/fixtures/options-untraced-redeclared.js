/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: `page` can still be the parameter that `var page` has the name of.
define(["N/ui/serverWidget"], (ui) => {
	function onRequest(page) {
		var page;
		if (page.request.method === "GET") page = ui.createForm({ title: "A" });
		page.addButton({ label: "A" });
	}
	return { onRequest: onRequest };
});
