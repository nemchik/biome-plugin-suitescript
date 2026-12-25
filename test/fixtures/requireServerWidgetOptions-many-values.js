/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: `ten`. Not `eleven`, which is given more values than are read.
define(["N/ui/serverWidget"], (ui) => {
	const onRequest = (context) => {
		let ten;
		switch (context.request.parameters.page) {
			case "0":
				ten = ui.createForm({ title: "0" });
				break;
			case "1":
				ten = ui.createForm({ title: "1" });
				break;
			case "2":
				ten = ui.createForm({ title: "2" });
				break;
			case "3":
				ten = ui.createForm({ title: "3" });
				break;
			case "4":
				ten = ui.createForm({ title: "4" });
				break;
			case "5":
				ten = ui.createForm({ title: "5" });
				break;
			case "6":
				ten = ui.createForm({ title: "6" });
				break;
			case "7":
				ten = ui.createForm({ title: "7" });
				break;
			case "8":
				ten = ui.createForm({ title: "8" });
				break;
			case "9":
				ten = ui.createForm({ title: "9" });
				break;
		}
		ten.addButton({ label: "A" }); // needs the id
		let eleven;
		switch (context.request.parameters.page) {
			case "0":
				eleven = ui.createForm({ title: "0" });
				break;
			case "1":
				eleven = ui.createForm({ title: "1" });
				break;
			case "2":
				eleven = ui.createForm({ title: "2" });
				break;
			case "3":
				eleven = ui.createForm({ title: "3" });
				break;
			case "4":
				eleven = ui.createForm({ title: "4" });
				break;
			case "5":
				eleven = ui.createForm({ title: "5" });
				break;
			case "6":
				eleven = ui.createForm({ title: "6" });
				break;
			case "7":
				eleven = ui.createForm({ title: "7" });
				break;
			case "8":
				eleven = ui.createForm({ title: "8" });
				break;
			case "9":
				eleven = ui.createForm({ title: "9" });
				break;
			case "10":
				eleven = ui.createForm({ title: "10" });
				break;
		}
		eleven.addButton({ label: "A" });
	};
	return { onRequest };
});
