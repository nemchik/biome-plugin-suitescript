/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// Entry points set on the `module` that define provides.
define(["module"], (module) => {
	const _saveRecord = (context) => { // reported
		if (context.currentRecord) return true;
	};
	module.exports = {
		saveRecord: _saveRecord,
		validateField(context) { // reported
			if (context.fieldId) return true;
		},
	};
});
