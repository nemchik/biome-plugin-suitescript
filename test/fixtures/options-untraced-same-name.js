/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: `page` gets a grid too, from a variable with the same name as the form's.
define(["N/ui/serverWidget", "./grid"], (ui, grid) => {
	let page;
	const toForm = () => {
		let made;
		made = ui.createForm({ title: "A" });
		page = made;
	};
	const toGrid = () => {
		let made;
		made = grid.make();
		page = made;
	};
	const onRequest = (context) => {
		if (context.request.method === "GET") toForm();
		else toGrid();
		page.addButton({ label: "A" });
	};
	return { onRequest };
});
