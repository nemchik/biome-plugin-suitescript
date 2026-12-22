// Matrix: an ES module with no N/ import and an invalid @NScriptType. Only a valid tag
// makes an ES module SuiteScript, so this is neither a script nor a library: the entry
// point rules leave its functions alone, and noUnsupportedScriptType reports the tag.
/**
 * @NApiVersion 2.1
 * @NScriptType NotAScriptType
 */
export function pageInit() { /* empty */ }
export function validateField(context) {
	console.log(context.fieldId);
}
