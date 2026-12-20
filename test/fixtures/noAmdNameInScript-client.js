// A named define in a client script: NetSuite finds no script type function at record
// creation, as for a server script, so this is noAmdNameInScript's.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define("named", [], () => ({
	pageInit() {},
}));
