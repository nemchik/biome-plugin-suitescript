// Matrix: a client script compiled to AMD, which sets its entry points on `exports`. The
// rules cannot read those names, so none of its functions is taken for an entry point.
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
