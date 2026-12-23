/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// Validators written under another name. One finding for each reported function.
function checkDelete(context) { // reported: declared outside the define that returns it
	if (context.sublistId) return true;
}
define(["N/log"], (log) => {
	const _saveRecord = (context) => { // reported
		if (context.currentRecord) return true;
	};
	function checkField(context) { // reported once, for the first entry point it is
		if (!context.fieldId) return;
		return true;
	}
	const checkInsert = async () => true; // reported: async
	const always = () => true;
	const unused = { validateDelete: logOnly };
	// Not reported: only an object the module does not return holds it.
	function logOnly(context) {
		log.debug("field", context.fieldId);
	}
	// Not reported: assigned again, so what it holds is not known.
	let changing = (context) => {
		log.debug("field", context.fieldId);
	};
	changing = always;
	const script = {
		saveRecord: _saveRecord,
		validateField: checkField,
		validateLine: checkField,
		pageInit: logOnly,
		fieldChanged: changing,
		postSourcing: () => unused,
	};
	script.validateInsert = checkInsert;
	script.validateDelete = checkDelete;
	return script;
});
