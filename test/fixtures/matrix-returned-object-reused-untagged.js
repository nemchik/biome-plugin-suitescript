// An untagged client script whose returned object is used on a right side (#359). The names
// that can be read still make it a script, not a library, so its module scope is not checked
// as a library's, and `saveRecord`, which it does not return, is not an entry point.
define(["N/search"], (search) => {
	const found = search.lookupFields({
		type: "customer",
		id: 1,
		columns: ["email"],
	});
	const pageInit = () => found;
	function saveRecord() {
		log.debug("found", found);
	}
	const handlers = { helper: () => found, saveLater: saveRecord };
	handlers.pageInit = pageInit;
	handlers.fieldChanged = handlers.pageInit;
	return handlers;
});
