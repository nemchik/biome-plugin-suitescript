// A tagged client script with entry-point-named functions outside its define. NetSuite
// calls only what the define returns, so neither function is an entry point:
// requireClientValidateReturn and noCommentOnlyEntryPoints leave both alone.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
function validateField(context) {
	console.log(context);
}
function fieldChanged() { /* empty */ }
define([], () => {
	const pageInit = () => true;
	return { pageInit };
});
