// Matrix: a tagged Suitelet with code at top level, in its define and in a later define.
// Only the first define's returned names are entry points; the tag gives all of the
// file's code the server side.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function topLevel() {
	window.alert('top');
	console.log('top');
}
function execute() { /* empty */ }
define([], () => {
	function onRequest() { /* empty */ }
	console.log('first');
	return { onRequest };
});
define([], () => {
	function beforeLoad() { /* empty */ }
	window.alert('later');
	return { beforeLoad, topLevel, execute };
});
