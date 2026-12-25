// Not reported: no SuiteScript, only methods that have the names of N/query's, a form's and a response's (#384).
export function build(grid) {
	grid.createColumn({ label: "Name" });
	grid.addField({ label: "Name" });
}
export function send(response) {
	response.setHeader({ name: "a" });
}
export function createColumn(options) {
	return options;
}
createColumn({ label: "Name" });
