/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// Entry points set on the `exports` that define provides.
define(["exports", "N/log"], (exports, log) => {
	const myLine = (context) => { // reported
		if (context.sublistId) return true;
	};
	exports.validateLine = myLine;
	exports.validateField = function (context) { // reported
		if (context.fieldId) return true;
	};
	exports.saveRecord = () => true;
	// Not reported: set on another object.
	const other = {};
	other.validateInsert = (context) => {
		log.debug("line", context.sublistId);
	};
});
