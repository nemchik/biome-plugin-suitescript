// Matrix: a client script compiled to AMD, which sets its entry points on `exports`. Only
// requireClientValidateReturn reads those names; no other rule takes the functions for
// entry points.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["require", "exports"], (require, exports) => {
	exports.pageInit = () => {
		// nothing yet
	};
	exports.validateField = (context) => {
		if (context.fieldId) return true;
	};
});
