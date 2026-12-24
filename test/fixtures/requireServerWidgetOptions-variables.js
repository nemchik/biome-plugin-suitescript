/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported, each on its own line: every value the variable is given is a form, or none.
define(["N/ui/serverWidget"], (ui) => {
	function onRequest(context) {
		const isFirst = context.request.method === "GET";
		if (isFirst) {
			var twice = ui.createForm({ title: "A" });
		} else {
			var twice = ui.createForm({ title: "B" });
		}
		twice.addButton({ label: "A" }); // needs the id
		const either = isFirst ? ui.createForm({ title: "A" }) : ui.createForm({ title: "B" });
		either.addButton({ label: "A" }); // needs the id
		let kept = undefined;
		kept = kept || ui.createForm({ title: "A" });
		kept.addButton({ label: "A" }); // needs the id
		kept = null;
		let one = ui.createForm({ title: "A" });
		let other = one;
		one = other;
		other = one;
		one.addButton({ label: "A" }); // needs the id
	}
	return { onRequest };
});
