// Matrix: a client script compiled to AMD, which sets its entry points on `exports`. The
// rules that check what an entry point does read those names (src/lib/entry-point-lookup.ts).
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
