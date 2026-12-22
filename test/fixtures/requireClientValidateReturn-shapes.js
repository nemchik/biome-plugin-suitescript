/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// The ways a script returns its validators. One finding for each reported function.
define(["N/log"], (log) => {
	// Reported: assigned to the returned object.
	const script = {};
	script.validateField = function (context) {
		if (context.fieldId) return true;
	};
	script.validateLine = (context) => {
		if (!context.sublistId) return;
		return true;
	};
	// Not reported: the rule goes by name, and this function has another.
	const checkInsert = (context) => {
		if (context.sublistId) return true;
	};
	script.validateInsert = checkInsert;
	// Reported once, as async: the promise counts as true, so its missing value does not matter.
	script.saveRecord = async (context) => {
		if (context.currentRecord) return true;
	};
	// Not reported: not a validator.
	script.fieldChanged = (context) => {
		if (context.fieldId) return;
		log.debug("field", context.fieldId);
	};
	return script;
});
