/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: a parameter, of an entry point or bound to a module, that is given another value.
define(["./answers", "N/query", "N/ui/serverWidget"], (answers, query, ui) => {
	query = answers.wrap(query);
	const onRequest = (context) => {
		answers.go({
			// Not the entry point: another function gets it.
			onRequest(answer) {
				answer.response.write({});
			},
		});
		ui = answers.mock;
		ui.createForm({ title: "A" }).addButton({ label: "A" });
		query.createColumn({});
		context = answers.make();
		context.response.write({});
	};
	return { onRequest };
});
