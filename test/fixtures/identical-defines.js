/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// Two identical defines (#287). NetSuite uses the first, so only the first is checked.
define([], () => {
	function pageInit(context) { /* later */ }
	function saveRecord(context) {}
	return { pageInit, recalc: pageInit, saveRecord };
});
define([], () => {
	function pageInit(context) { /* later */ }
	function saveRecord(context) {}
	return { pageInit, recalc: pageInit, saveRecord };
});
