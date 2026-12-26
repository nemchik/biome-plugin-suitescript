// Matrix: an ES module with no N/ import and an invalid @NScriptType. The tag makes it
// SuiteScript whatever its value, so its exports are read as entry points, those of a client
// script, and noUnsupportedScriptType reports the tag.
/**
 * @NApiVersion 2.1
 * @NScriptType NotAScriptType
 */
export function pageInit() { /* empty */ }
export function validateField(context) {
	console.log(context.fieldId);
}
