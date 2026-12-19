// requireDefineInScript: a client script with a top-level require and no define. NetSuite
// finds no script type function at record creation, as for a server script.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
require(["N/currentRecord"], (currentRecord) => {
	const pageInit = () => currentRecord.get();
	return { pageInit };
});
