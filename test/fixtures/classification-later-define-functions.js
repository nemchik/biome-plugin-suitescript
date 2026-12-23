// A tagged client script whose later define holds entry-point-named functions. NetSuite
// uses only the first define, so neither is an entry point: requireClientValidateReturn
// and noCommentOnlyEntryPoints leave both alone.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
	const pageInit = () => true;
	return { pageInit };
});
define([], () => {
	function validateField(context) {
		console.log(context);
	}
	function fieldChanged() { /* empty */ }
	return { other: 1, validateField, fieldChanged };
});
