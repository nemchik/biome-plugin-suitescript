// Matrix: a tagged Suitelet as an ES module with no N/ import, using client globals.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
export function onRequest() { /* empty */ }
export function helper() {
	console.log('server');
	window.alert('server');
}
